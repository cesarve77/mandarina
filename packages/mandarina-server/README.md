# mandarina-server

## Dependencias con vulnerabilidades conocidas

`prisma-binding` (peerDependency) no recibe más versiones y fija transitivas vulnerables
(`jsonwebtoken` 8, `node-fetch` 2.6.0 vía `cross-fetch`, `yargs-parser` vía `yargs`).
Este paquete las parchea con `overrides` de npm, pero como `prisma-binding` lo instala
la app consumidora, hay que copiar lo mismo en el `package.json` de la app:

```json
"overrides": {
  "prisma-binding": {
    "jsonwebtoken": "^9.0.3",
    "node-fetch": "^2.6.7",
    "yargs-parser": "^13.1.2"
  }
}
```

Con npm hace falta la versión 11 o superior: npm 10 ignora los `overrides` anidados cuando ya existe
`package-lock.json` y deja instaladas las versiones vulnerables.

Si la app usa yarn en lugar de npm, el equivalente es:

```json
"resolutions": {
  "prisma-binding/**/jsonwebtoken": "^9.0.3",
  "prisma-binding/**/node-fetch": "^2.6.7",
  "prisma-binding/**/yargs-parser": "^13.1.2"
}
```

`prisma-binding` solo usa `jsonwebtoken` para `sign({}, secret)` con HS256, que sigue
funcionando en la versión 9. Queda sin arreglo el aviso moderado de `uuid` 3 que arrastra
`graphql-tools` 3: forzarlo a `uuid` 11 rompe `graphql-tools`, así que se acepta.
