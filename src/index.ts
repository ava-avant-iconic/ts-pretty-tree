// ts-pretty-tree – Render tree structures as beautiful Unicode/ASCII diagrams

// ── Types ────────────────────────────────────────────────────────────────────

/** A single node in the tree */
export interface TreeNode {
  /** Display label for this node */
  label: string;
  /** Child nodes */
  children?: TreeNode[];
}

/** Style presets for tree rendering */
export type TreeStyle = 'unicode' | 'ascii' | 'rounded' | 'bold';

/** Custom style overrides */
export interface TreeStyleConfig {
  /** Vertical connector (│) */
  vertical: string;
  /** Branch connector (├──) middle child */
  branch: string;
  /** Last branch connector (└──) */
  last: string;
  /** Indent padding for continuation lines */
  indent: string;
}

/** Options for tree rendering */
export interface TreeRenderOptions {
  /** Style preset or custom config (default: 'unicode') */
  style?: TreeStyle | TreeStyleConfig;
  /** Indent width multiplier (default: 1) */
  indentWidth?: number;
  /** Include root node in output (default: true) */
  showRoot?: boolean;
  /** Maximum depth to render (-1 = unlimited, default: -1) */
  maxDepth?: number;
  /** Colorize function applied to labels */
  colorize?: (label: string, depth: number, isLast: boolean) => string;
}

// ── Built-in styles ──────────────────────────────────────────────────────────

const STYLES: Record<string, TreeStyleConfig> = {
  unicode: { vertical: '│   ', branch: '├── ', last: '└── ', indent: '    ' },
  ascii: { vertical: '|   ', branch: '|-- ', last: '`-- ', indent: '    ' },
  rounded: { vertical: '│   ', branch: '╰── ', last: '╰── ', indent: '    ' },
  bold: { vertical: '┃   ', branch: '┣━━ ', last: '┗━━ ', indent: '    ' },
};

function resolveStyle(style: TreeStyle | TreeStyleConfig): TreeStyleConfig {
  if (typeof style === 'string') {
    return STYLES[style] ?? STYLES.unicode;
  }
  return style;
}

// ── Core renderer ────────────────────────────────────────────────────────────

function renderNode(
  node: TreeNode,
  prefix: string,
  isLast: boolean,
  depth: number,
  style: TreeStyleConfig,
  options: Required<Omit<TreeRenderOptions, 'style' | 'colorize'>> & {
    colorize?: (label: string, depth: number, isLast: boolean) => string;
  },
): string {
  const connector = isLast ? style.last : style.branch;
  const label = options.colorize
    ? options.colorize(node.label, depth, isLast)
    : node.label;

  const lines: string[] = [`${prefix}${connector}${label}`];

  if (
    options.maxDepth !== -1 &&
    depth >= options.maxDepth
  ) {
    return lines.join('\n');
  }

  const children = node.children ?? [];
  for (let i = 0; i < children.length; i++) {
    const childIsLast = i === children.length - 1;
    const childPrefix = prefix + (isLast ? style.indent : style.vertical);
    lines.push(
      renderNode(childIsLast ? children[i] : children[i], childPrefix, childIsLast, depth + 1, style, options),
    );
  }

  return lines.join('\n');
}

// ── Public API ───────────────────────────────────────────────────────────────

/**
 * Render a tree structure as a string diagram.
 *
 * @param root - The root tree node
 * @param options - Render options
 * @returns The rendered tree string
 *
 * @example
 * ```ts
 * import { renderTree } from 'ts-pretty-tree';
 *
 * const tree = renderTree({
 *   label: 'project',
 *   children: [
 *     { label: 'src', children: [
 *       { label: 'index.ts' },
 *       { label: 'utils.ts' },
 *     ]},
 *     { label: 'package.json' },
 *     { label: 'README.md' },
 *   ],
 * });
 *
 * console.log(tree);
 * // project
 * // ├── src
 * // │   ├── index.ts
 * // │   └── utils.ts
 * // ├── package.json
 * // └── README.md
 * ```
 */
export function renderTree(root: TreeNode, options: TreeRenderOptions = {}): string {
  const style = resolveStyle(options.style ?? 'unicode');
  const indentWidth = options.indentWidth ?? 1;
  const showRoot = options.showRoot ?? true;
  const maxDepth = options.maxDepth ?? -1;
  const colorize = options.colorize;

  const resolved = { indentWidth, showRoot, maxDepth, colorize };

  if (maxDepth === 0 && showRoot) {
    const rootLabel = colorize ? colorize(root.label, 0, true) : root.label;
    return rootLabel;
  }

  if (!showRoot) {
    const children = root.children ?? [];
    const lines = children.map((child, i) =>
      renderNode(child, '', i === children.length - 1, 0, style, resolved),
    );
    return lines.join('\n');
  }

  const rootLabel = colorize ? colorize(root.label, 0, true) : root.label;
  const children = root.children ?? [];
  const childLines = children.map((child, i) =>
    renderNode(child, '', i === children.length - 1, 1, style, resolved),
  );

  return [rootLabel, ...childLines].join('\n');
}

/**
 * Build a TreeNode from a flat list of path-like strings.
 *
 * @param paths - Array of path strings (e.g. ['src/index.ts', 'src/utils.ts'])
 * @param separator - Path separator (default: '/')
 * @returns A TreeNode representing the merged hierarchy
 *
 * @example
 * ```ts
 * const tree = buildFromPaths(['src/index.ts', 'src/utils.ts', 'package.json']);
 * console.log(renderTree(tree));
 * ```
 */
export function buildFromPaths(paths: string[], separator: string = '/'): TreeNode {
  const root: TreeNode = { label: '.', children: [] };

  for (const path of paths) {
    const parts = path.split(separator).filter(Boolean);
    let current = root;

    for (const part of parts) {
      let child = current.children?.find((c) => c.label === part);
      if (!child) {
        child = { label: part, children: [] };
        if (!current.children) current.children = [];
        current.children.push(child);
      }
      current = child;
    }
  }

  // Sort children: directories (with children) first, then files, both alphabetically
  const sortNodes = (nodes: TreeNode[]): TreeNode[] => {
    return nodes.sort((a, b) => {
      const aHasChildren = (a.children?.length ?? 0) > 0;
      const bHasChildren = (b.children?.length ?? 0) > 0;
      if (aHasChildren !== bHasChildren) return aHasChildren ? -1 : 1;
      return a.label.localeCompare(b.label);
    }).map((node) => {
      if (node.children?.length) {
        return { ...node, children: sortNodes(node.children) };
      }
      return node;
    });
  };

  root.children = sortNodes(root.children ?? []);

  // If root only has one child directory, collapse
  if (root.children?.length === 1) {
    return root.children[0];
  }

  return root;
}

/**
 * TreeBuilder – fluent API for constructing trees.
 *
 * @example
 * ```ts
 * const tree = new TreeBuilder('project')
 *   .child('src', b => b
 *     .child('index.ts')
 *     .child('utils.ts'))
 *   .child('package.json')
 *   .build();
 * ```
 */
export class TreeBuilder {
  private node: TreeNode;

  constructor(label: string) {
    this.node = { label, children: [] };
  }

  child(label: string, configure?: (builder: TreeBuilder) => TreeBuilder): TreeBuilder {
    const childBuilder = new TreeBuilder(label);
    if (configure) {
      configure(childBuilder);
    }
    if (!this.node.children) this.node.children = [];
    this.node.children.push(childBuilder.build());
    return this;
  }

  build(): TreeNode {
    return { ...this.node };
  }

  render(options?: TreeRenderOptions): string {
    return renderTree(this.build(), options);
  }
}
