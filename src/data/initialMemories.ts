import type { Memory, CoupleSettings, Milestone } from '../types';

export const initialSettings: CoupleSettings = {
  userName1: 'Partner 1',
  userName2: 'Partner 2',
  startDate: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  customTitle: 'Our Keepsake Scrapbook',
  passcode: '1234',
  supabaseUrl: '',
  supabaseAnonKey: '',
};

export const initialMemories: Memory[] = [
  {
    id: 'mem-sample-1',
    title: 'First Coffee Date',
    date: new Date(Date.now() - 150 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    time: '10:30 AM',
    location: {
      name: 'Cornerstone Coffeehouse',
      city: 'Austin, TX',
      lat: 30.2672,
      lng: -97.7431,
    },
    photos: [
      {
        id: 'p-sample-1',
        url: 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1000&q=80',
        caption: 'Two iced lattes and hours of talking',
        filter: 'warm',
      },
    ],
    note: 'We meant to grab a quick coffee and ended up talking until the shop closed. Best first date ever.',
    writtenBy: 'Partner 1',
    mood: 'cozy',
    tags: ['First Date', 'Coffee'],
    favorite: true,
    tapeStyle: 'rose',
    sticker: 'coffee',
    createdAt: Date.now() - 150 * 24 * 60 * 60 * 1000,
  },
  {
    id: 'mem-sample-2',
    title: 'Sunset Picnic at the Overlook',
    date: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    time: '6:45 PM',
    location: {
      name: 'Mount Bonnell Overlook',
      city: 'Austin, TX',
      lat: 30.3208,
      lng: -97.7736,
    },
    photos: [
      {
        id: 'p-sample-2',
        url: 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=1000&q=80',
        caption: 'Golden hour views',
        filter: 'sunset',
      },
    ],
    note: 'Brought a blanket, strawberries, and watched the sky turn pink and gold.',
    writtenBy: 'Partner 2',
    mood: 'romantic',
    tags: ['Sunset', 'Picnic'],
    favorite: true,
    tapeStyle: 'kraft',
    sticker: 'heart',
    secretNote: 'This was the night I knew you were my forever person.',
    isSecretScratched: false,
    createdAt: Date.now() - 90 * 24 * 60 * 60 * 1000,
  },
  {
    id: 'mem-sample-3',
    title: 'Boardwalk Arcade & Ice Cream',
    date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    time: '8:00 PM',
    location: {
      name: 'Sunset Pier Arcade',
      city: 'Santa Monica, CA',
      lat: 34.0092,
      lng: -118.4974,
    },
    photos: [
      {
        id: 'p-sample-3',
        url: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1000&q=80',
        caption: 'Rematch at skee-ball!',
        filter: 'vintage',
      },
    ],
    note: 'Won a giant plushie and shared waffle cones on the pier.',
    writtenBy: 'Both',
    mood: 'laughing',
    tags: ['Arcade', 'Road Trip'],
    favorite: false,
    tapeStyle: 'washi-dots',
    sticker: 'ticket',
    createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
  },
];

export const initialMilestones: Milestone[] = [
  {
    id: 'm1',
    title: 'First Date',
    date: initialMemories[0].date,
    description: 'Where our story officially started.',
    icon: '☕',
    completed: true,
  },
  {
    id: 'm2',
    title: 'First Weekend Trip',
    date: initialMemories[2].date,
    description: 'Exploring somewhere new together.',
    icon: '🚗',
    completed: true,
  },
  {
    id: 'm3',
    title: '1 Year Anniversary',
    date: new Date(Date.now() + 185 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    description: 'Celebrating 365 days of memories together!',
    icon: '🎉',
    completed: false,
  },
];
