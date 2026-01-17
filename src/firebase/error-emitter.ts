import type { FirestorePermissionError } from './errors';

type AppEvents = {
  'permission-error': (error: FirestorePermissionError) => void;
};

type EventName = keyof AppEvents;
type Listener<T extends EventName> = AppEvents[T];

const listeners: { [K in EventName]?: Listener<K>[] } = {};

class AppEventEmitter {
  emit<T extends EventName>(event: T, ...args: Parameters<AppEvents[T]>): boolean {
    const eventListeners = listeners[event];
    if (eventListeners) {
      eventListeners.forEach(listener => {
        // @ts-ignore
        listener(...args);
      });
      return true;
    }
    return false;
  }

  on<T extends EventName>(event: T, listener: Listener<T>): this {
    if (!listeners[event]) {
      listeners[event] = [];
    }
    listeners[event]!.push(listener);
    return this;
  }

  off<T extends EventName>(event: T, listener: Listener<T>): this {
    const eventListeners = listeners[event];
    if (eventListeners) {
      const index = eventListeners.indexOf(listener);
      if (index > -1) {
        eventListeners.splice(index, 1);
      }
    }
    return this;
  }
}

export const errorEmitter = new AppEventEmitter();
