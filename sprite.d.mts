export interface SpriteIcon {
  name: string
  svg: string
  compactSvg?: string
}

export interface SpriteOptions {
  compact?: boolean
  cssStroke?: boolean
}

export declare function createSprite(
  icons: readonly SpriteIcon[],
  names: Iterable<string>,
  options?: SpriteOptions,
): string
