export declare function isPositive(value: unknown): boolean

/** Returns the original stroke for CSS lengths or invalid scaling inputs. */
export declare function resolveIconStroke(
  size: number | string,
  strokeWidth?: number | string,
  absolute?: boolean,
  viewBoxWidth?: number,
): number | string
