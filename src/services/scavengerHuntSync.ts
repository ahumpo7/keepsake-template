import { getSupabaseClient } from './cloudSync';
import type { 
  CoupleSettings, 
  ScavengerScoreboard, 
  ScavengerGameState, 
  ScavengerSubmission,
  ScavengerPlayer
} from '../types';
import { INITIAL_SCOREBOARD } from '../types';

const STORAGE_KEYS = {
  SCOREBOARD: 'picturesofme_scavenger_scoreboard_v1',
  ACTIVE_GAME: 'picturesofme_scavenger_game_state_v1',
  ACTIVE_PLAYER: 'picturesofme_scavenger_player_v1',
};

// --- Player Selection Cache ---

export function getCachedPlayer(): ScavengerPlayer {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_PLAYER);
    if (saved === 'Andrew' || saved === 'Stephanie') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'Stephanie'; // Default to Stephanie first!
}

export function setCachedPlayer(player: ScavengerPlayer) {
  try {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_PLAYER, player);
  } catch {
    // ignore
  }
}

// --- Scoreboard Persistence ---

export function getLocalScoreboard(): ScavengerScoreboard {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SCOREBOARD);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.stephanieWins === 'number' && typeof parsed.andrewWins === 'number') {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Error reading local scavenger scoreboard:', err);
  }
  return INITIAL_SCOREBOARD;
}

export function setLocalScoreboard(sb: ScavengerScoreboard) {
  try {
    localStorage.setItem(STORAGE_KEYS.SCOREBOARD, JSON.stringify(sb));
  } catch (err) {
    console.warn('Error saving local scavenger scoreboard:', err);
  }
}

export async function fetchScoreboard(settings?: CoupleSettings): Promise<ScavengerScoreboard> {
  const local = getLocalScoreboard();
  const client = getSupabaseClient(settings);
  if (!client) return local;

  try {
    const { data, error } = await client
      .from('couple_memories')
      .select('data')
      .eq('id', 'scavenger_hunt_scoreboard')
      .maybeSingle();

    if (!error && data?.data) {
      const remote = data.data as ScavengerScoreboard;
      if (typeof remote.stephanieWins === 'number' && typeof remote.andrewWins === 'number') {
        // Compare timestamps to keep freshest
        if (!local.lastUpdated || remote.lastUpdated >= local.lastUpdated) {
          setLocalScoreboard(remote);
          return remote;
        }
      }
    }
  } catch (err) {
    console.warn('Error fetching cloud scavenger scoreboard:', err);
  }

  return local;
}

export async function saveScoreboard(scoreboard: ScavengerScoreboard, settings?: CoupleSettings): Promise<boolean> {
  const updated: ScavengerScoreboard = {
    ...scoreboard,
    lastUpdated: Date.now(),
  };

  setLocalScoreboard(updated);
  broadcastHuntEvent('scoreboard_update', updated, settings);

  const client = getSupabaseClient(settings);
  if (!client) return true;

  try {
    const { error } = await client.from('couple_memories').upsert({
      id: 'scavenger_hunt_scoreboard',
      data: updated,
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch (err) {
    console.warn('Error saving cloud scavenger scoreboard:', err);
    return false;
  }
}

// --- Active Game Persistence ---

export function getLocalActiveGame(): ScavengerGameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_GAME);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn('Error reading local active scavenger game:', err);
  }
  return null;
}

export function setLocalActiveGame(game: ScavengerGameState | null) {
  try {
    if (!game) {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_GAME);
    } else {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_GAME, JSON.stringify(game));
    }
  } catch (err) {
    console.warn('Error saving local active scavenger game:', err);
  }
}

export async function fetchActiveGame(settings?: CoupleSettings): Promise<ScavengerGameState | null> {
  const local = getLocalActiveGame();
  const client = getSupabaseClient(settings);
  if (!client) return local;

  try {
    const { data, error } = await client
      .from('couple_memories')
      .select('data')
      .eq('id', 'scavenger_hunt_active_game')
      .maybeSingle();

    if (!error && data?.data) {
      const remote = data.data as ScavengerGameState;
      setLocalActiveGame(remote);
      return remote;
    }
  } catch (err) {
    console.warn('Error fetching cloud active scavenger game:', err);
  }

  return local;
}

export async function saveActiveGame(game: ScavengerGameState, settings?: CoupleSettings): Promise<boolean> {
  setLocalActiveGame(game);
  broadcastHuntEvent('game_state_update', game, settings);

  const client = getSupabaseClient(settings);
  if (!client) return true;

  try {
    const { error } = await client.from('couple_memories').upsert({
      id: 'scavenger_hunt_active_game',
      data: game,
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch (err) {
    console.warn('Error saving active scavenger game to cloud:', err);
    return false;
  }
}

export async function clearActiveGame(settings?: CoupleSettings): Promise<boolean> {
  setLocalActiveGame(null);
  broadcastHuntEvent('game_cleared', {}, settings);

  const client = getSupabaseClient(settings);
  if (!client) return true;

  try {
    const { error } = await client
      .from('couple_memories')
      .delete()
      .eq('id', 'scavenger_hunt_active_game');
    return !error;
  } catch (err) {
    console.warn('Error clearing active scavenger game from cloud:', err);
    return false;
  }
}

// --- Supabase Realtime Channel & Broadcasts ---

let activeRealtimeChannel: any = null;

export function broadcastHuntEvent(eventName: string, payload: any, settings?: CoupleSettings) {
  const client = getSupabaseClient(settings);
  if (!client || !activeRealtimeChannel) return;

  try {
    activeRealtimeChannel.send({
      type: 'broadcast',
      event: eventName,
      payload,
    });
  } catch (err) {
    console.warn(`Error broadcasting scavenger event [${eventName}]:`, err);
  }
}

export function subscribeToScavengerEvents(
  settings: CoupleSettings | undefined,
  onEvent: (event: string, payload: any) => void
): () => void {
  const client = getSupabaseClient(settings);
  if (!client) {
    return () => {};
  }

  try {
    if (activeRealtimeChannel) {
      client.removeChannel(activeRealtimeChannel);
      activeRealtimeChannel = null;
    }

    const channel = client.channel('scavenger-hunt-room', {
      config: {
        broadcast: { ack: false, self: false },
      },
    });

    channel
      .on('broadcast', { event: '*' }, (message: any) => {
        if (message && message.event) {
          onEvent(message.event, message.payload);
        }
      })
      .subscribe((status: string) => {
        if (status === 'SUBSCRIBED') {
          // Channel is active
        }
      });

    activeRealtimeChannel = channel;

    return () => {
      try {
        client.removeChannel(channel);
        if (activeRealtimeChannel === channel) {
          activeRealtimeChannel = null;
        }
      } catch {
        // ignore
      }
    };
  } catch (err) {
    console.warn('Failed to subscribe to Scavenger Realtime channel:', err);
    return () => {};
  }
}
