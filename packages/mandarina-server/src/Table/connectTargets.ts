import {Schema} from "mandarina";

/**
 * A record a mutation links to through a nested `connect` or `set`.
 * `where` is the unique input the client sent (`{id}`, `{email}`, ...), `path` the dotted relation path
 * from the root schema (e.g. `parents.user`), used in the error message.
 */
export interface ConnectTarget {
    type: string
    where: any
    path: string
}

export interface ConnectTargets {
    targets: ConnectTarget[]
    /** ids of the records created by the same mutation; a `set` lists them next to the existing ones */
    createdIds: Set<string>
}

const asArray = (value: any): any[] => value === undefined || value === null ? [] : Array.isArray(value) ? value : [value]
const isObject = (value: any) => typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Walk a mutation `data` object and collect every record it links through `connect` / `set`, at any depth
 * (inside nested `create`, `update` and `upsert` too). Scalar list `set` (e.g. `roles: {set: [...]}`) is not a
 * relation and is ignored.
 */
export const collectConnectTargets = (schema: Schema, data: any, path = '', result: ConnectTargets = {
    targets: [],
    createdIds: new Set()
}): ConnectTargets => {
    if (!isObject(data)) return result
    for (const field of Object.keys(data)) {
        let def: ReturnType<Schema['getPathDefinition']>
        try {
            def = schema.getPathDefinition(field)
        } catch (e) {
            continue
        }
        if (!def || !def.isTable) continue
        const operations = data[field]
        if (!isObject(operations)) continue
        const type = def.type as string
        const isArray = !!def.isArray
        const target = Schema.getInstance(type)
        const fieldPath = path ? `${path}.${field}` : field
        for (const operation of Object.keys(operations)) {
            const value = operations[operation]
            switch (operation) {
                case 'connect':
                case 'set':
                    asArray(value).forEach((where) => {
                        if (isObject(where)) result.targets.push({type, where, path: fieldPath})
                    })
                    break
                case 'create':
                    asArray(value).forEach((item) => {
                        if (isObject(item) && typeof item.id === 'string') result.createdIds.add(item.id)
                        collectConnectTargets(target, item, fieldPath, result)
                    })
                    break
                case 'update':
                    // a list relation sends [{where, data}], a single relation sends the data itself
                    asArray(value).forEach((item) => collectConnectTargets(target, isArray ? item?.data : item, fieldPath, result))
                    break
                case 'upsert':
                    asArray(value).forEach((item) => {
                        if (isObject(item?.create) && typeof item.create.id === 'string') result.createdIds.add(item.create.id)
                        collectConnectTargets(target, item?.create, fieldPath, result)
                        collectConnectTargets(target, item?.update, fieldPath, result)
                    })
                    break
            }
        }
    }
    return result
}

/** Collect the connect targets of the arguments of a root mutation (create / update / upsert / updateMany). */
export const collectMutationConnectTargets = (schema: Schema, args: any): ConnectTargets => {
    const result: ConnectTargets = {targets: [], createdIds: new Set()}
    if (!isObject(args)) return result
    if (isObject(args.create) && typeof args.create.id === 'string') result.createdIds.add(args.create.id)
    if (isObject(args.data) && typeof args.data.id === 'string') result.createdIds.add(args.data.id)
    collectConnectTargets(schema, args.data, '', result)
    collectConnectTargets(schema, args.create, '', result)
    collectConnectTargets(schema, args.update, '', result)
    return result
}

/** A target that only names a record created by the same mutation needs no check. */
export const isCreatedInSameMutation = (target: ConnectTarget, createdIds: Set<string>) => {
    const keys = Object.keys(target.where)
    return keys.length === 1 && keys[0] === 'id' && createdIds.has(target.where.id)
}
