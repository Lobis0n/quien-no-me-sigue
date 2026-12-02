/**
 * Guarda qué cuentas ya revisó la persona, solo en este navegador.
 * Si el almacenamiento no está disponible (modo incógnito, permisos), funciona en memoria.
 */
export class ReviewedStore {
  private readonly items: Set<string>;

  constructor(
    private readonly key = 'qnms:reviewed',
    private readonly storage: Storage | null = safeLocalStorage(),
  ) {
    this.items = new Set(this.read());
  }

  has(username: string): boolean {
    return this.items.has(username);
  }

  set(username: string, reviewed: boolean): void {
    if (reviewed) this.items.add(username);
    else this.items.delete(username);
    this.write();
  }

  get all(): ReadonlySet<string> {
    return this.items;
  }

  private read(): string[] {
    try {
      const parsed: unknown = JSON.parse(this.storage?.getItem(this.key) ?? '[]');
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  }

  private write(): void {
    try {
      this.storage?.setItem(this.key, JSON.stringify([...this.items]));
    } catch {
      /* sin almacenamiento: queda en memoria */
    }
  }
}

function safeLocalStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
