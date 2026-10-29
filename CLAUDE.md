# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Qué es

Mandarina es un framework CRUD sobre React + Apollo (cliente) y Prisma 1 / `prisma-binding` + graphql-yoga (servidor). A partir de una única definición `Schema` se derivan: el datamodel de Prisma, los resolvers GraphQL con permisos por rol, las queries/mutations del cliente y los formularios/listas de Ant Design.

Monorepo **sin** workspaces ni lerna: cada paquete en `packages/` tiene su propio `node_modules`, `package-lock.json` y `.npmrc` (yarn ya no se usa). **Hace falta npm ≥ 11** (`npm i -g npm@11`): npm 10 tiene un bug por el que, al instalar con `package-lock.json` presente, ignora los `overrides` anidados y reescribe el lock sin los parches de seguridad; `npm run install-all` lo comprueba antes de instalar. Los `.npmrc` llevan `legacy-peer-deps=true` para que npm no instale automáticamente las peerDependencies (mismo comportamiento que yarn 1): todo lo que hace falta para compilar está en `devDependencies`. Los tres paquetes se publican en npm con la misma versión (actualmente 2.7.x) y el `package.json` raíz también la lleva.

- `packages/mandarina` — núcleo isomórfico: `Schema`, validadores, `Auth`, y los componentes de operaciones (`Find`, `FindOne`, `Create`, `Update`, `Delete`).
- `packages/mandarina-server` — `Table`, `CustomAction`, `Mandarina` (ensambla resolvers) y el CLI `manda-cli`.
- `packages/mandarina-antd` — UI con antd 3 + uniforms 1.x: `CreateForm`/`UpdateForm`/`DeleteForm`, `ActionForm`, `List`, `ListVirtualized`, campos `uniforms/*`.
- `docs/` + `website/` — fuentes de la documentación (antes Docusaurus v1). La dependencia `docusaurus` y los scripts `start`/`publish-docs` se eliminaron de la raíz por vulnerabilidades sin arreglo; ya no se puede levantar ni publicar sin reinstalar Docusaurus.

## Comandos

Desde la raíz:

```bash
npm run tsc            # compila los 3 paquetes a packages/*/build (mandarina → server → antd, en ese orden)
npm run bump-publish   # sube versión en raíz + 3 paquetes (ver scripts/bump-publish.js: --publish, --git, --dry-run)
npm run publish        # publica los 3 paquetes sin subir versión
npm run install-all    # reinstala dependencias de la raíz y de los 3 paquetes (borra node_modules)
```

Comprobar tipos sin tocar `build/`:

```bash
npx tsc -p packages/mandarina --noEmit
npx tsc -p packages/mandarina-server --noEmit
npx tsc -p packages/mandarina-antd/tsconfig.js.json --noEmit
```

Tests (jest + ts-jest, se ejecutan dentro de cada paquete):

```bash
cd packages/mandarina && npx jest --config jest.config.js src/utils.test.ts   # un solo archivo
cd packages/mandarina && npx jest --config jest.config.js -t "nombre del test"
cd packages/mandarina-server && npx jest src/Table/Table.test.ts
```

- En `mandarina` y `mandarina-antd` hay que pasar `--config jest.config.js`: existe a la vez la clave `jest` en `package.json` y jest aborta por "Multiple configurations found".
- **La suite está mayormente rota**: a día de hoy sólo pasa `packages/mandarina/src/utils.test.ts`. El resto falla por errores de TS en los propios tests (p. ej. `bm` sin definir), suites vacías, o `ts-jest` no instalado en `mandarina-antd`. No asumas que un test en rojo lo has roto tú; la verificación fiable es el type-check de arriba.
- No hay linter configurado. Los scripts raíz `test-gen-files`, `test-server` y `test-prisma-deploy` apuntan a un directorio `__TEST__/` que no existe en el repo.
- `npm audit` dentro de cada paquete es la forma de auditar (con `legacy-peer-deps` sólo audita lo instalado, no las peerDependencies). `mandarina-server` y `mandarina-antd` llevan `overrides` de npm en su `package.json` para parchear transitivas de `prisma-binding` (jsonwebtoken, node-fetch, yargs-parser) y de `antd` 3 (node-fetch, immutable), que son peerDependencies y no reciben más versiones; las apps consumidoras tienen que copiar esos mismos `overrides` (o su equivalente `resolutions` si usan yarn). Los tres paquetes también fijan con `overrides` apollo-client/react-apollo/graphql/@types/react. npm rechaza un override que contradiga una dependencia directa (`EOVERRIDE`): por eso `mandarina-server`, que tiene `@types/node` como peerDependency, lo unifica con una devDependency `@types/node ^24` en lugar de un override. El `uuid` que arrastra `graphql-tools` 3 vía `prisma-binding` no tiene arreglo y queda como riesgo aceptado.

## Particularidades del build

- **`packages/*/build/` está versionado en git** y es lo que se publica (`main: build/index.js`). Tras cambiar `src/`, ejecuta `npm run tsc` y haz commit también de `build/`.
- `lodash` y `@types/lodash` de la raíz **no son residuales**: `packages/mandarina` no los tiene en su `node_modules` y `tsc` los resuelve subiendo hasta la raíz.
- Los paquetes se importan entre sí por la salida compilada, incluso con rutas profundas: `mandarina/build/Schema/Schema`, `mandarina/build/Operations/Mutate`, etc. `mandarina-server` y `mandarina-antd` resuelven `mandarina` mediante la devDependency `"mandarina": "file:../mandarina"`, que npm instala como symlink en su `node_modules` (no hay `npm link` global; `scripts/bump-publish.js` deja esas entradas `file:` sin tocar y sólo versiona las peerDependencies). Por eso **un cambio en `packages/mandarina/src` no es visible para los otros paquetes hasta recompilar `mandarina`**.
- `mandarina-antd` compila en dos pasadas: `tsconfig.ts.json` (allowJs, sólo los `src/uniforms/*.js`, que son JS escrito a mano y sí están versionados) y `tsconfig.js.json` (el resto en TS con declaraciones). `index.ts` carga los campos uniforms con `require(...)`.
- Los `.js`, `.jsx` y `.js.map` que aparecen junto a los `.ts/.tsx` en `src/` (sin seguimiento en git) son restos de compilaciones del IDE, no código fuente: no los edites. `delete-js.ts` en la raíz sirve para borrarlos. La excepción son `packages/mandarina-antd/src/uniforms/*.js`.
- TS 4.9.5, target es5/commonjs, con `noImplicitAny`, `strictNullChecks`, `noUnusedLocals` y `noImplicitReturns`. Las versiones de `apollo-client` 2.6.4, `react-apollo` 2.5.6, `graphql` 16.12.0 (la misma que usa la app consumidora `hss`) y React 16.8 están fijadas vía `overrides`/peerDependencies; no las subas de paso. `graphql` ≥ 16 publica `GraphQLError` como clase ES2015 nativa: con `target: es5` **no se puede hacer `class X extends GraphQLError`** (falla en runtime), por eso `Errors/GraphQLErrors.ts` usa funciones factoría.

## Arquitectura

### Registros estáticos por nombre

`Schema`, `Table`, `CustomAction` y `ValidatorCreator` se auto-registran en `X.instances[name]` dentro del constructor y lanzan error si el nombre se repite (`UniqueSchemaError`, `UniqueActionError`). Las relaciones entre schemas se expresan como **string** con el nombre del otro schema (`type: 'Post'` o `['Post']`) y se resuelven de forma perezosa con `Schema.getInstance`. Consecuencias: basta con hacer `require` de un archivo para registrarlo y el orden de carga importa poco; también implica que dos schemas (o tablas, o acciones) no pueden compartir nombre dentro del mismo proceso.

### Schema (`packages/mandarina/src/Schema/Schema.ts`)

- `new Schema(shape, {name, permissions, indexes, errorFromServerMapper})`. `applyDefinitionsDefaults` normaliza cada campo (label, validadores, `isTable`, `isArray`, permisos, opciones `table`/`form`/`list`).
- `schema.names` deriva del nombre todos los identificadores GraphQL al estilo Prisma 1 (`user`, `users`, `usersConnection`, `createUser`, `updateManyUsers`, `UserWhereInput`, …). Cliente y servidor dependen de esta misma convención.
- Los campos anidados se direccionan con rutas con punto (`author.profile.name`); `getPathDefinition` atraviesa sub-schemas y `Schema.cleanKey` elimina índices de array (`items.0.name` → `items.name`).
- Permisos: listas de roles por acción (`read|create|update|delete`) a nivel de schema y de campo, con los roles especiales `everybody` y `nobody`. `validateQuery`, `validateMutation` y `validateConnection` son las que aplica el servidor.
- Validadores: se crean con `ValidatorCreator` y se referencian en el shape por instancia, por nombre o como `{nombre: parámetro}` (`Schema.mapValidators`).

### Servidor (`packages/mandarina-server/src`)

- La app consumidora tiene un `mandarina.json` en su raíz (`getConfig` en `cli/utils.ts`; lee desde `process.cwd()`): `dir.schemas` (obligatorio), `dir.tables`, `dir.actions`, `dir.prisma`, `dir.generated`, más `prisma.{host,port,database,stage}`, `secret` y `options.auth`. `Mandarina.load()` recorre esos directorios y hace `require` de todos los `.js` (es decir, de la salida compilada de la app).
- `Mandarina.getQuery()` / `getMutation()` combinan `table.getDefaultActions(...)` de todas las `Table` y `action.getActions()` de todas las `CustomAction` en los mapas de resolvers para graphql-yoga. `Mandarina.configure({getUser})` define cómo obtener `{id, roles}` a partir del contexto.
- `Table.getDefaultActions` genera un resolver por cada nombre de operación. Flujo: `getUser` → hook `beforeValidate` → `insertWhereIntoInfo` → validación de permisos → hook `before{Create|Update|Delete|Query}` → `context.prisma.request(queryString, args)` → hook `after*`. La acción se infiere de los 6 primeros caracteres del nombre de la operación. La query "single" se reescribe a la plural para poder aplicarle el `where` de seguridad.
- `insertWhereIntoInfo` reescribe el AST de la operación entrante (`graphql/language` `visit`): inyecta el `options.where(user, action, operationName)` de la tabla combinándolo con `AND` con el `where` del cliente, y devuelve la lista de campos pedidos para validarlos. Aunque resuelve también la `Table` de los campos array anidados, la condición `table === this` (desde 2020) hace que el `where` de las tablas relacionadas **no** se inyecte. Es el núcleo de la seguridad a nivel de fila; cualquier cambio aquí afecta a todas las apps.
- Errores al usuario: graphql-yoga 5 enmascara como `Unexpected error.` cualquier error que no sea `GraphQLError` (y también un `GraphQLError` cuyo `originalError` no lo sea). Por eso los errores de permisos de `Schema.validate*` (`401.x, …`), los de `CustomAction` (`401, …`) y el "no encontrado" de `Table` (`404, …`) se crean con `unauthorizedError`/`notFoundError` de `mandarina/build/Errors/GraphQLErrors` (también exportados desde `mandarina`), que devuelven un `GraphQLError` con `extensions.code` `UNAUTHORIZED`/`NOT_FOUND` y `schema`/`field`/`action`. Los mensajes conservan el prefijo `401` porque el `onError` de las apps lo busca con `indexOf('401')`.
- Hooks: por tabla (`tableOptions.hooks`) y globales (`Table.setGlobalHooks`, `CustomAction.setGlobalHook`). `callHook` desciende recursivamente por las mutaciones anidadas (`create`/`update`/`connect`… dentro de `args.data`) e invoca los hooks de las tablas hijas.
- `CustomAction(schema | nombre, {actions})`: mutations a medida con `permission`, `fields` y `result`; el schema (opcional) define el input.
- CLI `manda-cli` (`cli/index.ts`), siempre ejecutado desde la raíz de la app consumidora: `create` (clona `mandarina-boilerplate`), `gen-files`, `gen-prisma2` (escribe un schema de Prisma 2 en `dir.prisma2`, incluyendo los `indexes` del schema), `deploy` (`prisma deploy` con `secret`) y `watch` (regenera al cambiar schemas/tablas). `gen-files` carga los schemas y escribe en `dir.prisma` los `*.model.graphql` (uno por `Table` y sus sub-schemas), `*.input.graphql` y `*.operation.graphql` por cada `CustomAction`, el `prisma.yml` y, si `options.auth`, la operación `AuthFields`.

### Cliente (`packages/mandarina/src/Operations`, `Auth`)

- `Find`/`FindOne` y `Create`/`Update`/`Delete` reciben `schema` + `fields` (rutas con punto) y construyen el documento GraphQL con `buildQueryFromFields` usando `schema.names`. `Mutate` transforma el modelo plano del formulario en mutaciones anidadas de Prisma (`create`/`update`/`connect`/`deleteMany`, ver `getSubSchemaMutations`) y `refetchQueries` refresca las queries de los schemas afectados.
- `Auth` y `AuthFind*` filtran `fields` en el cliente: reciben `userRoles` y se quedan con los campos para los que `schema.getFieldPermission(field, action, roles)` es verdadero (para `update` calculan además `readFields`). Es sólo UX; la comprobación real la hace el servidor en `Table`. De ahí salen `AuthCreateForm`, `AuthUpdateForm`, `AuthList` y `AuthListVirtualized` en `mandarina-antd`.

### UI (`packages/mandarina-antd/src`)

- `Bridge.ts` adapta `Schema` a la interfaz bridge de uniforms (props de campo, errores, valores iniciales, validador). `Forms.tsx` envuelve `Create`/`Update`/`Delete` con `AutoForm`; `uniforms/AutoField.js` elige el componente según la definición del campo, y `TableField`/`HiddenTableField`/`ListField`/`NestField` manejan relaciones.
- `List` (paginada) y `ListVirtualized` (react-window, columnas reordenables por arrastre y redimensionables, ocultar columnas, filtros) usan las opciones `list` de cada campo del schema: `CellComponent`, `filterMethod`, `filterComponent`, etc. Cada filtro se convierte en un `where` de Prisma mediante el `filterMethod` del campo o, por defecto, `getDefaultFilterMethod` de `List/ListFilters.tsx`; `ListVirtualized` los combina todos en la query.
