import { Args, validate, type Method, type Service } from "./service.ts";

export interface HandlerTarget {
  handle(name: string, invoke: (args: unknown[]) => Promise<unknown>, declaration: object): void;
}

export class ServiceHost {
  services: Service[];

  constructor(services: Service[]) {
    this.services = services;
    for (let left = 0; left < services.length; left += 1) {
      for (let right = left + 1; right < services.length; right += 1) {
        if (services[left].name === services[right].name) {
          throw new Error('duplicate service "' + services[left].name + '"');
        }
      }
    }
    for (let left = 0; left < services.length; left += 1) {
      for (let right = left; right < services.length; right += 1) {
        for (const first of services[left].methods) {
          for (const second of services[right].methods) {
            if (left === right && first === second) continue;
            if (first.name === second.name) {
              throw new Error(
                'duplicate method "' +
                  first.name +
                  '" in services "' +
                  services[left].name +
                  '" and "' +
                  services[right].name +
                  '"',
              );
            }
          }
        }
      }
    }
  }

  register(target: HandlerTarget): void {
    for (const service of this.services) {
      for (const entry of service.methods) target.handle(entry.name, this.handlerFor(entry), entry);
    }
  }

  private handlerFor(entry: Method): (args: unknown[]) => Promise<unknown> {
    return async (args) => {
      const error = validate(entry, args);
      if (error !== null) throw new Error(error);
      return entry.invoke(new Args(args));
    };
  }

  methodNames(): string[] {
    const names: string[] = [];
    for (const service of this.services) for (const entry of service.methods) names.push(entry.name);
    names.sort();
    return names;
  }

  eventNames(): string[] {
    const names: string[] = [];
    for (const service of this.services) {
      for (const name of service.events) if (!names.includes(name)) names.push(name);
    }
    names.sort();
    return names;
  }

  serviceOf(method: string): string | null {
    for (const service of this.services) {
      for (const entry of service.methods) if (entry.name === method) return service.name;
    }
    return null;
  }

  emitter(serviceName: string, emit: (name: string, value: unknown) => void): (name: string, value: unknown) => void {
    let found: Service | null = null;
    for (const service of this.services) if (service.name === serviceName) found = service;
    if (found === null) throw new Error('unknown service "' + serviceName + '"');
    const owner = found;
    return (name: string, value: unknown): void => {
      if (!owner.events.includes(name)) {
        process.stderr.write('carlos: service "' + serviceName + '" did not declare event "' + name + '"\n');
        return;
      }
      emit(name, value);
    };
  }
}
