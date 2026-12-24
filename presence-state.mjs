export const LEASE_MS=300000;
export function presenceState({member,lease,connected,offsetKnown,now}){
 if(!member||member.role!=='assistente'||member.active!==true)return 'paused';
 if(!connected||!offsetKnown||!Number.isFinite(now))return 'unknown';
 if(!lease||lease.state!=='monitoring'||!Number.isFinite(lease.ts)||lease.ts>now+2000||now-lease.ts>=LEASE_MS)return 'idle';
 return 'monitoring';
}
