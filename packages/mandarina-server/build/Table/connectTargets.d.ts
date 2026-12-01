import { Schema } from "mandarina";
/**
 * A record a mutation links to through a nested `connect` or `set`.
 * `where` is the unique input the client sent (`{id}`, `{email}`, ...), `path` the dotted relation path
 * from the root schema (e.g. `parents.user`), used in the error message.
 */
export interface ConnectTarget {
    type: string;
    where: any;
    path: string;
}
export interface ConnectTargets {
    targets: ConnectTarget[];
    /** ids of the records created by the same mutation; a `set` lists them next to the existing ones */
    createdIds: Set<string>;
}
/**
 * Walk a mutation `data` object and collect every record it links through `connect` / `set`, at any depth
 * (inside nested `create`, `update` and `upsert` too). Scalar list `set` (e.g. `roles: {set: [...]}`) is not a
 * relation and is ignored.
 */
export declare const collectConnectTargets: (schema: Schema, data: any, path?: string, result?: ConnectTargets) => ConnectTargets;
/** Collect the connect targets of the arguments of a root mutation (create / update / upsert / updateMany). */
export declare const collectMutationConnectTargets: (schema: Schema, args: any) => ConnectTargets;
/** A target that only names a record created by the same mutation needs no check. */
export declare const isCreatedInSameMutation: (target: ConnectTarget, createdIds: Set<string>) => boolean;
