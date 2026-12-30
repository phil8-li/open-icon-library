export interface SpriteIcon {
  name: string
  svg: string
  compactSvg?: string
}

export interface SpriteOptions {
  size?: number | string
  compact?: boolean
  cssStroke?: boolean
}

export declare function spriteHref(name: string, size: number | string, lookup: (id: string) => unknown, compact?: boolean): string

export declare function createSprite<T extends SpriteIcon, O extends SpriteOptions = SpriteOptions>(
  icons: readonly T[],
  names: Iterable<O extends { size: number | string } ? T["name"] : string>,
  options?: O,
): string
