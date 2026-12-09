export function scopeByTenant<T extends Record<string, unknown>>(
  communityId: string,
  filter: T = {} as T,
): T & { communityId: string } {
  return {
    ...filter,
    communityId,
  };
}

export function scopeByOwner<T extends Record<string, unknown>>(
  communityId: string,
  ownerUid: string,
  filter: T = {} as T,
): T & { communityId: string; ownerUid: string } {
  return {
    ...filter,
    communityId,
    ownerUid,
  };
}
