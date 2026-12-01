import { Prisma } from "prisma-binding";
import { ActionType } from "mandarina/build/Auth/Auth";
import { Schema } from "mandarina";
import { ErrorFromServerMapper } from "mandarina/build/Schema/Schema";
import { UserType } from "../Mandarina";
import { GraphQLResolveInfo } from "graphql";
/**
 *
 * A Table instance is the representation of the one of several of the followings:
 * Physic table in the data base
 * Form
 * List of results
 */
export declare class Table {
    static instances: {
        [name: string]: Table;
    };
    protected static hooks: Hooks;
    protected static connectWheres: {
        [schemaName: string]: ConnectWhereFunction;
    };
    schema: Schema;
    name: string;
    options: TableSchemaOptions & TableShapeOptions;
    constructor(schema: Schema, tableOptions?: TableShapeOptions);
    static setGlobalHooks: (hooks: Hooks) => void;
    /**
     * Connect policy for a schema without a Table (see `TableShapeOptions.connectWhere`). Creating a Table only to
     * hold it would also expose its default resolvers and change the generated datamodel. A Table's own
     * `connectWhere` takes precedence.
     */
    static setConnectWhere(schemaName: string, connectWhere: ConnectWhereFunction): void;
    static getInstance(name: string): Table;
    getFields(): string[];
    shouldHasManyUpdate(): boolean;
    getDefaultActions(type: operationType): {
        [resolverName: string]: (_: any, args: any, context: Context, info: any) => void;
    };
    /**
     * Every record a mutation links through a nested `connect` / `set` must pass the `connectWhere` of its table.
     * Without it a user could attach records it is not allowed to touch (e.g. another family's bank or members)
     * to a record it owns: the schema permissions only check the `id` field of the target, not which record it is.
     * Schemas without `connectWhere` (or `Table.setConnectWhere`) keep the previous behaviour (only the `id`
     * permission). Records created by the same mutation are skipped, since `set` lists them next to the existing
     * ones.
     */
    validateConnects: (args: any, user: UserType | null | undefined, context: Context, operationName: string) => Promise<void>;
    insertWhereIntoInfo: (info: GraphQLResolveInfo, user: UserType | null | undefined, isSingleMutation: boolean | undefined, action: ActionType, operationName: string) => {
        fields: string[];
        queryString: string;
    };
    /**
     * Go back a mutation object to the original object
     */
    /**
     * Simple wrapper to execute the table hook if exists and sub hook (nested hooks)
     *
     * @param name
     * @param actionType
     * @param _
     * @param args
     * @param context
     * @param info
     */
    callHook(schemaName: string, name: HookName, _: any, args: any, context: any, info: GraphQLResolveInfo): Promise<void>;
}
export interface Context {
    prisma: Prisma;
    [others: string]: any;
}
export interface Hook {
    (_: any, args: any, context: any, info: any): Promise<any> | void | any;
}
export type operationType = "mutation" | "query";
export type Hooks = {
    beforeValidate?: Hook;
    afterValidate?: Hook;
    validationFailed?: Hook;
    beforeCreate?: Hook;
    beforeDelete?: Hook;
    beforeUpdate?: Hook;
    beforeSave?: Hook;
    afterCreate?: Hook;
    afterDelete?: Hook;
    afterUpdate?: Hook;
    beforeQuery?: Hook;
    afterQuery?: Hook;
};
export interface TableSchemaOptions {
    virtual?: boolean;
    hooks?: Hooks;
    filters?: Filter[];
}
export type Filter = {
    [field: string]: {
        roles: string[];
        operator: string;
        value: any;
    };
};
export interface TableShapeOptions extends TableSchemaOptions {
    errorFromServerMapper?: ErrorFromServerMapper;
    where?: (user: UserType | null | undefined, action: WhereActionType, operationName: string) => any;
    /**
     * Opt in to checking the records other mutations link to this table through a nested `connect` / `set`:
     * `true` reuses `where(user, 'connect', operationName)`, a function returns the filter to apply. The target
     * must match it, otherwise the mutation fails with 401.5. An empty or undefined filter allows any record.
     */
    connectWhere?: true | ConnectWhereFunction;
}
export type ConnectWhereFunction = (user: UserType | null | undefined, operationName: string) => any;
/** `where` also receives `connect` when a table opts in with `connectWhere: true` */
export type WhereActionType = ActionType | 'connect';
export type HookName = 'beforeValidate' | 'afterValidate' | 'validationFailed' | 'beforeCreate' | 'beforeDelete' | 'beforeUpdate' | 'afterCreate' | 'afterDelete' | 'afterUpdate' | 'beforeQuery' | 'afterQuery';
