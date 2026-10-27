


TableField

Props:

**query**:\
*type*: string\
*required*\
*description*: comma separate of fields list, to get "id" and "text" from. eg: "id,name" the generate object {id:"xxxxxx",:name:"mandarina"} is passed to extractor function (see bellow), to extract the id and the text to be shown in the select combo

**extractor**:\
*type*: function\
default: return a object {value, label} where value should be the value in the select (normally id) and label the text in the option
*params*:\
get one param the object result of the query, e.g: for  query: "id,name" get  {id:"xxxxxx",:name:"mandarina"} 




## Dependencias con vulnerabilidades conocidas

`antd` 3 (peerDependency) está en fin de vida y arrastra `immutable` 3.7 y `node-fetch` 1.x
a través de `rc-editor-mention` / `draft-js`, componentes que mandarina-antd no usa. Este
paquete los parchea con `overrides` de npm; la app consumidora, que es quien instala
`antd`, tiene que copiar lo mismo en su `package.json`:

```json
"overrides": {
  "antd": {
    "node-fetch": "^2.6.7",
    "immutable": "^3.8.3"
  }
}
```

Con npm hace falta la versión 11 o superior: npm 10 ignora los `overrides` anidados cuando ya existe
`package-lock.json` y deja instaladas las versiones vulnerables.

Si la app usa yarn en lugar de npm, el equivalente es:

```json
"resolutions": {
  "antd/**/node-fetch": "^2.6.7",
  "antd/**/immutable": "^3.8.3"
}
```
