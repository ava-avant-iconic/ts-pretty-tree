# ts-pretty-tree

Render tree structures as beautiful Unicode/ASCII diagrams. Zero-dep, fully typed, perfect for CLIs and debug logging.

## Install

```bash
npm install ts-pretty-tree
```

## Usage

### Basic Tree Rendering

```ts
import { renderTree } from 'ts-pretty-tree';

const output = renderTree({
  label: 'project',
  children: [
    { label: 'src', children: [
      { label: 'index.ts' },
      { label: 'utils.ts' },
    ]},
    { label: 'package.json' },
    { label: 'README.md' },
  ],
});

console.log(output);
```

Output:
```
project
├── src
│   ├── index.ts
│   └── utils.ts
├── package.json
└── README.md
```

### Build from Paths

```ts
import { buildFromPaths, renderTree } from 'ts-pretty-tree';

const tree = buildFromPaths([
  'src/index.ts',
  'src/utils.ts',
  'package.json',
  'README.md',
]);

console.log(renderTree(tree));
```

### Fluent Builder API

```ts
import { TreeBuilder } from 'ts-pretty-tree';

const output = new TreeBuilder('project')
  .child('src', b => b
    .child('index.ts')
    .child('utils.ts'))
  .child('package.json')
  .render({ style: 'bold' });
```

### Style Presets

- `unicode` (default) — `├── └── │`
- `ascii` — `|-- \`-- |`
- `bold` — `┣━━ ┗━━ ┃`
- `rounded` — `╰── ╰── │`

## API

### `renderTree(root, options?)`

Renders a `TreeNode` to a string.

### `buildFromPaths(paths, separator?)`

Builds a `TreeNode` from an array of path strings.

### `TreeBuilder`

Fluent API for constructing trees.

## License

MIT
