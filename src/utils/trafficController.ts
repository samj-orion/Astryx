import { rateLimit } from './rateLimit';

interface TrafficState {
  totalRequests: number;
  activeUsers: number;
  capacityLimit: number;
  queue: string[];
}

const TRAFFIC_CONFIG = {
  MAX_CONCURRENT_OPERATIONS: 50000, // Threshold for queueing
  THROTTLE_MS: 100,               // Delay for queued requests
  CACHE_TTL_MS: 300000,           // 5 minutes cache for static data
};

class TrafficController {
  private state: TrafficState = {
    totalRequests: 0,
    activeUsers: 0,
    capacityLimit: 100000, // Simulation of a 1 Lakh capacity
    queue: [],
  };

  /**
   * 🛡️ LOAD BALANCER: Simulates request distribution and queuing
   */
  public async executeSecureAction<T>(actionId: string, action: () => Promise<T>): Promise<T> {
    // 🛡️ SECURITY: Check for Blocked Identity (IP simulation)
    const blockState = rateLimit.isIdentityBlocked();
    if (blockState.isBlocked) {
      throw new Error(`SECURITY ACCESS DENIED: Your identity is flagged and blocked. Time remaining: ${blockState.timeLeft}s. Reason: ${blockState.reason}`);
    }

    this.state.totalRequests++;
    
    // 🛡️ SECURITY: Check traffic volume and auto-block if excessive
    if (!rateLimit.checkTraffic(actionId, 50, 10000)) { // 50 requests in 10s is a violation
      rateLimit.blockIdentity(3600000); // Block for 1 hour
      throw new Error("SECURITY ALERT: Excessive request volume detected. Identity has been temporarily blocked for 1 hour.");
    }
    
    // 1. Check if system is under heavy load
    if (this.state.activeUsers >= TRAFFIC_CONFIG.MAX_CONCURRENT_OPERATIONS) {
      console.warn(`[LOAD BALANCER] High traffic detected. Queuing operation: ${actionId}`);
      await this.waitInQueue(actionId);
    }

    this.state.activeUsers++;
    try {
      return await action();
    } finally {
      this.state.activeUsers--;
      this.removeFromQueue(actionId);
    }
  }

  private waitInQueue(id: string): Promise<void> {
    this.state.queue.push(id);
    const position = this.state.queue.length;
    const delay = position * TRAFFIC_CONFIG.THROTTLE_MS;
    
    return new Promise(resolve => setTimeout(resolve, Math.min(delay, 5000)));
  }

  private removeFromQueue(id: string) {
    this.state.queue = this.state.queue.filter(qId => qId !== id);
  }

  /**
   * 🛡️ FRONTEND CACHING: Prevents redundant backend hits under load
   */
  private cache = new Map<string, { data: any; timestamp: number }>();

  public getCachedData<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < TRAFFIC_CONFIG.CACHE_TTL_MS) {
      return cached.data;
    }
    return null;
  }

  public setCachedData(key: string, data: any) {
    this.cache.set(key, { data, timestamp: Date.now() });
  }
}

export const trafficController = new TrafficController();
