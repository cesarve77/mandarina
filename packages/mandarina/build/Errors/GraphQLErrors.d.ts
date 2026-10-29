import { GraphQLError } from 'graphql';
/**
 * Error codes used in `extensions.code` of the GraphQLErrors thrown by mandarina.
 */
export type MandarinaErrorCode = 'UNAUTHORIZED' | 'NOT_FOUND';
export interface MandarinaErrorExtensions {
    /** Schema (table) involved */
    schema?: string;
    /** Field (dot path) involved, if any */
    field?: string;
    /** Action attempted: read | create | update | delete | custom action name */
    action?: string;
    [key: string]: any;
}
/**
 * Builds a GraphQLError that graphql-yoga (and any spec compliant server) delivers to the client
 * as is, instead of masking it as "Unexpected error.".
 *
 * These are factory functions and not subclasses on purpose: graphql >= 16 ships `GraphQLError`
 * as a native ES2015 class and this package is compiled to ES5, so `class X extends GraphQLError`
 * would throw "Class constructor GraphQLError cannot be invoked without 'new'" at runtime.
 *
 * `originalError` is deliberately never set: graphql-yoga only lets a GraphQLError through unmasked
 * when the whole `originalError` chain is made of GraphQLErrors.
 */
export declare const createGraphQLError: (message: string, code: MandarinaErrorCode, extensions?: MandarinaErrorExtensions) => GraphQLError;
/**
 * Permission denied (401). The message keeps the "401" prefix because clients
 * (apollo `onError` links) match on it.
 */
export declare const unauthorizedError: (message: string, extensions?: MandarinaErrorExtensions) => GraphQLError;
/**
 * The record does not exist, or the row level security (`Table.options.where`) hides it (404).
 */
export declare const notFoundError: (message: string, extensions?: MandarinaErrorExtensions) => GraphQLError;
export declare const isUnauthorizedError: (error: any) => boolean;
export declare const isNotFoundError: (error: any) => boolean;
