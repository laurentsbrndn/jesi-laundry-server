// Type-checks src/ the way the Vercel build does, so a failure shows up here instead of in a deploy.
//
// This is an EMULATION of the resolver in @vercel/node (27.x), not the real Vercel build. For
// TypeScript 6 it checks each file with a LanguageService whose resolveModuleNames calls
// ts.resolveModuleName(name, containingFile, options, ts.sys) WITHOUT the importing file's module
// format. Under NodeNext that resolves with the "require" condition, so a dual package such as
// helmet gives an ESM file its index.d.cts typings, which differ from the index.d.mts that a plain
// `tsc --noEmit` picks. Only the files under src/ that are not tests are checked, like the deploy.
// If @vercel/node changes this resolver, update this script (see docs/CI_CD.md).
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ts = createRequire(import.meta.url)('typescript')

const parsed = ts.getParsedCommandLineOfConfigFile(
  path.join(root, 'tsconfig.json'),
  { noEmit: true },
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
      throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'))
    },
  },
)
if (parsed === undefined) throw new Error('Could not read tsconfig.json')

const options = parsed.options
const srcDir = path.join(root, 'src') + path.sep
const files = parsed.fileNames.filter(
  (file) =>
    file.startsWith(srcDir) &&
    !file.startsWith(path.join(root, 'src', 'generated') + path.sep) &&
    !file.endsWith('.test.ts') &&
    !file.endsWith('.d.ts'),
)

const host = {
  getScriptFileNames: () => files,
  getScriptVersion: () => '1',
  getScriptSnapshot: (file) => {
    const text = ts.sys.readFile(file)
    return text === undefined ? undefined : ts.ScriptSnapshot.fromString(text)
  },
  getCurrentDirectory: () => root,
  getCompilationSettings: () => options,
  getDefaultLibFileName: (opts) => ts.getDefaultLibFilePath(opts),
  fileExists: ts.sys.fileExists,
  readFile: ts.sys.readFile,
  readDirectory: ts.sys.readDirectory,
  directoryExists: ts.sys.directoryExists,
  getDirectories: ts.sys.getDirectories,
  // The emulated part: no resolution mode is passed, exactly like @vercel/node.
  resolveModuleNames: (names, containingFile) =>
    names.map((name) => ts.resolveModuleName(name, containingFile, options, ts.sys).resolvedModule),
}

const service = ts.createLanguageService(host, ts.createDocumentRegistry())
const diagnostics = files.flatMap((file) => [
  ...service.getSyntacticDiagnostics(file),
  ...service.getSemanticDiagnostics(file),
])

if (diagnostics.length > 0) {
  const format = {
    getCanonicalFileName: (file) => file,
    getCurrentDirectory: () => root,
    getNewLine: () => '\n',
  }
  process.stderr.write(ts.formatDiagnostics(diagnostics, format))
  process.stderr.write(
    `\ncheck-vercel-types: ${diagnostics.length} error(s) when src/ is checked the way the Vercel build does it.\n` +
      'A plain "tsc --noEmit" passes, so this is usually a package whose index.d.cts and index.d.mts differ\n' +
      '(see the helmet "paths" entry in tsconfig.json). Fix: docs/CI_CD.md, section "Cek tipe ala Vercel".\n',
  )
  process.exit(1)
}

process.stdout.write(`check-vercel-types: ${files.length} files OK\n`)
