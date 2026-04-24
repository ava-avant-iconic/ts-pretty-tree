import { renderTree, buildFromPaths, TreeBuilder } from './index';
import type { TreeNode, TreeStyleConfig } from './index';

// ── renderTree ───────────────────────────────────────────────────────────────

describe('renderTree', () => {
  const sampleTree: TreeNode = {
    label: 'project',
    children: [
      {
        label: 'src',
        children: [
          { label: 'index.ts' },
          { label: 'utils.ts' },
        ],
      },
      { label: 'package.json' },
      { label: 'README.md' },
    ],
  };

  it('renders a basic tree with unicode style', () => {
    const result = renderTree(sampleTree);
    expect(result).toContain('project');
    expect(result).toContain('├── src');
    expect(result).toContain('│   ├── index.ts');
    expect(result).toContain('│   └── utils.ts');
    expect(result).toContain('├── package.json');
    expect(result).toContain('└── README.md');
  });

  it('renders with ascii style', () => {
    const result = renderTree(sampleTree, { style: 'ascii' });
    expect(result).toContain('|-- src');
    expect(result).toContain('|   |-- index.ts');
    expect(result).toContain('|   `-- utils.ts');
    expect(result).toContain("`-- README.md");
  });

  it('renders with bold style', () => {
    const result = renderTree(sampleTree, { style: 'bold' });
    expect(result).toContain('┣━━ src');
    expect(result).toContain('┃   ┣━━ index.ts');
    expect(result).toContain('┗━━ README.md');
  });

  it('hides root when showRoot is false', () => {
    const result = renderTree(sampleTree, { showRoot: false });
    expect(result).not.toMatch(/^project/);
    expect(result).toContain('├── src');
  });

  it('respects maxDepth', () => {
    const result = renderTree(sampleTree, { maxDepth: 0 });
    const lines = result.split('\n');
    // Should only have the root line
    expect(lines).toHaveLength(1);
    expect(lines[0]).toBe('project');
  });

  it('respects maxDepth = 1', () => {
    const result = renderTree(sampleTree, { maxDepth: 1 });
    expect(result).toContain('project');
    expect(result).toContain('├── src');
    expect(result).toContain('├── package.json');
    expect(result).toContain('└── README.md');
    // Should NOT contain grandchildren
    expect(result).not.toContain('index.ts');
    expect(result).not.toContain('utils.ts');
  });

  it('applies colorize function', () => {
    const result = renderTree(sampleTree, {
      colorize: (label: string, depth: number) => `[${depth}]${label}`,
    });
    expect(result).toContain('[0]project');
    expect(result).toContain('[1]src');
    expect(result).toContain('[2]index.ts');
  });

  it('handles tree with no children', () => {
    const result = renderTree({ label: 'lonely' });
    expect(result).toBe('lonely');
  });

  it('handles custom style config', () => {
    const customStyle: TreeStyleConfig = {
      vertical: '||  ',
      branch: '|+  ',
      last: '\\-  ',
      indent: '    ',
    };
    const result = renderTree(
      { label: 'a', children: [{ label: 'b' }, { label: 'c' }] },
      { style: customStyle },
    );
    expect(result).toContain('|+  b');
    expect(result).toContain('\\-  c');
  });

  it('handles single child correctly', () => {
    const result = renderTree({
      label: 'root',
      children: [{ label: 'only-child' }],
    });
    expect(result).toContain('└── only-child');
    expect(result).not.toContain('├──');
  });
});

// ── buildFromPaths ───────────────────────────────────────────────────────────

describe('buildFromPaths', () => {
  it('builds tree from simple paths', () => {
    const tree = buildFromPaths(['src/index.ts', 'src/utils.ts', 'package.json']);
    const result = renderTree(tree);
    expect(result).toContain('src');
    expect(result).toContain('index.ts');
    expect(result).toContain('utils.ts');
    expect(result).toContain('package.json');
  });

  it('sorts directories before files', () => {
    const tree = buildFromPaths([
      'package.json',
      'src/index.ts',
      'README.md',
    ]);
    const result = renderTree(tree);
    // src (directory) should come before package.json and README.md
    const srcIdx = result.indexOf('src');
    const pkgIdx = result.indexOf('package.json');
    expect(srcIdx).toBeLessThan(pkgIdx);
  });

  it('handles deeply nested paths', () => {
    const tree = buildFromPaths(['a/b/c/d/e.txt']);
    const result = renderTree(tree);
    expect(result).toContain('a');
    expect(result).toContain('e.txt');
  });

  it('handles empty paths array', () => {
    const tree = buildFromPaths([]);
    expect(tree.children).toHaveLength(0);
  });

  it('respects custom separator', () => {
    const tree = buildFromPaths(['src\\index.ts', 'src\\utils.ts'], '\\');
    const result = renderTree(tree);
    expect(result).toContain('src');
    expect(result).toContain('index.ts');
  });
});

// ── TreeBuilder ──────────────────────────────────────────────────────────────

describe('TreeBuilder', () => {
  it('builds a tree fluently', () => {
    const tree = new TreeBuilder('project')
      .child('src', (b) =>
        b.child('index.ts').child('utils.ts'),
      )
      .child('package.json')
      .build();

    const result = renderTree(tree);
    expect(result).toContain('project');
    expect(result).toContain('├── src');
    expect(result).toContain('│   ├── index.ts');
    expect(result).toContain('│   └── utils.ts');
    expect(result).toContain('└── package.json');
  });

  it('renders directly via render()', () => {
    const result = new TreeBuilder('root')
      .child('a')
      .child('b')
      .render();

    expect(result).toContain('root');
    expect(result).toContain('├── a');
    expect(result).toContain('└── b');
  });

  it('passes render options', () => {
    const result = new TreeBuilder('root')
      .child('a')
      .child('b')
      .render({ style: 'ascii' });

    expect(result).toContain('|-- a');
    expect(result).toContain("`-- b");
  });

  it('handles deeply nested builders', () => {
    const result = new TreeBuilder('a')
      .child('b', (b) =>
        b.child('c', (c) =>
          c.child('d'),
        ),
      )
      .render();

    expect(result).toContain('a');
    expect(result).toContain('b');
    expect(result).toContain('c');
    expect(result).toContain('d');
  });
});
