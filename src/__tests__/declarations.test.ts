import path from 'path';
import ts from 'typescript';
import pkg from '../../package.json';

const root = path.resolve(__dirname, '../..');

// Emits the type declarations the same way `bob build` does for the published
// package, and returns them by file name.
const emitDeclarations = (): Map<string, string> => {
  const configPath = path.join(root, 'tsconfig.build.json');
  const { config } = ts.readConfigFile(configPath, ts.sys.readFile);
  const { options } = ts.parseJsonConfigFileContent(config, ts.sys, root);

  const program = ts.createProgram([path.join(root, 'src/index.tsx')], {
    ...options,
    noEmit: false,
    declaration: true,
    emitDeclarationOnly: true,
    outDir: path.join(root, 'lib/typescript'),
  });

  const files = new Map<string, string>();
  program.emit(undefined, (fileName, text) => {
    files.set(fileName, text);
  });
  return files;
};

// 'react/jsx-runtime' -> 'react', '@scope/name/sub' -> '@scope/name'
const packageName = (specifier: string): string =>
  specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/');

describe('published type declarations', () => {
  it('only import modules an app can resolve', () => {
    const resolvable = new Set([
      ...Object.keys((pkg as { dependencies?: object }).dependencies ?? {}),
      ...Object.keys(pkg.peerDependencies ?? {}),
    ]);

    const declarations = emitDeclarations();
    expect(declarations.size).toBeGreaterThan(0);

    const unresolvable: string[] = [];
    declarations.forEach((text, fileName) => {
      ts.preProcessFile(text).importedFiles.forEach(
        ({ fileName: specifier }) => {
          if (
            !specifier.startsWith('.') &&
            !resolvable.has(packageName(specifier))
          ) {
            unresolvable.push(
              `${path.relative(root, fileName)} imports '${specifier}'`
            );
          }
        }
      );
    });

    expect(unresolvable).toEqual([]);
  }, 60000);
});
