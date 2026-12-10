import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { downloadCsv } from '@infra/utils/csv.download';

// jsdom does not implement URL.createObjectURL / revokeObjectURL — install
// test doubles on the real URL constructor and restore the originals after.
const originalCreate = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
const originalRevoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');

const restore = (
  key: 'createObjectURL' | 'revokeObjectURL',
  d: PropertyDescriptor | undefined,
): void => {
  if (d === undefined) Reflect.deleteProperty(URL, key);
  else Object.defineProperty(URL, key, d);
};

describe('downloadCsv', () => {
  const createObjectURL = vi.fn((_blob: Blob) => 'blob:mock-url');
  const revokeObjectURL = vi.fn((_url: string) => undefined);
  let clicked: HTMLAnchorElement[] = [];
  let clickImpl: (anchor: HTMLAnchorElement) => void = () => undefined;

  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });
    clicked = [];
    clickImpl = () => undefined;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(this);
      clickImpl(this);
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    restore('createObjectURL', originalCreate);
    restore('revokeObjectURL', originalRevoke);
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
  });

  it('creates a text/csv UTF-8 blob with the content as-is (BOM preserved)', async () => {
    downloadCsv('clientes.csv', '\uFEFFa;b\r\n');

    const blob = createObjectURL.mock.calls[0][0];
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe('text/csv;charset=utf-8');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
  });

  it('clicks a temporary <a download> with the filename and the object URL, then removes it', () => {
    downloadCsv('clientes-2026.csv', 'x');

    expect(clicked).toHaveLength(1);
    const [anchor] = clicked;
    expect(anchor.download).toBe('clientes-2026.csv');
    expect(anchor.getAttribute('href')).toBe('blob:mock-url');
    expect(anchor.isConnected).toBe(false);
  });

  it('the anchor is attached to the document while clicked', () => {
    let connectedOnClick = false;
    clickImpl = (anchor) => {
      connectedOnClick = anchor.isConnected;
    };

    downloadCsv('c.csv', 'x');

    expect(connectedOnClick).toBe(true);
  });

  it('revokes the object URL on the next task, not synchronously', () => {
    downloadCsv('c.csv', 'x');

    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });

  it('still removes the anchor and revokes the URL when click() throws', () => {
    clickImpl = () => {
      throw new Error('blocked');
    };

    expect(() => {
      downloadCsv('c.csv', 'x');
    }).toThrow('blocked');
    expect(clicked[0]?.isConnected).toBe(false);
    vi.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });
});
