import type { BucketListItem } from '../types';

export const initialBucketList: BucketListItem[] = [];

export const curatedSuggestions: Omit<BucketListItem, 'status' | 'createdAt'>[] = [];
