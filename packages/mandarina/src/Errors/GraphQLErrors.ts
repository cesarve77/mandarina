import {GraphQLError} from 'graphql';

/**
 * Error codes used in `extensions.code` of the GraphQLErrors thrown by mandarina.
 */
export type MandarinaErrorCode = 'UNAUTHORIZED' | 'NOT_FOUND'

export interface MandarinaErrorExtensions {
    /** Schema (table) involved */
    schema?: string
    /** Field (dot path) involved, if any */
    field?: string
    /** Action attempted: read | create | update | delete | custom action name */
    action?: string

    [key: string]: any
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
export const createGraphQLError = (message: string, code: MandarinaErrorCode, extensions: MandarinaErrorExtensions = {}): GraphQLError =>
    new GraphQLError(message, {extensions: {code, ...extensions}})

/**
 * Permission denied (401). The message keeps the "401" prefix because clients
 * (apollo `onError` links) match on it.
 */
export const unauthorizedError = (message: string, extensions?: MandarinaErrorExtensions): GraphQLError =>
    createGraphQLError(message, 'UNAUTHORIZED', extensions)

/**
 * The record does not exist, or the row level security (`Table.options.where`) hides it (404).
 */
export const notFoundError = (message: string, extensions?: MandarinaErrorExtensions): GraphQLError =>
    createGraphQLError(message, 'NOT_FOUND', extensions)

export const isUnauthorizedError = (error: any): boolean =>
    error instanceof GraphQLError && !!error.extensions && error.extensions.code === 'UNAUTHORIZED'

export const isNotFoundError = (error: any): boolean =>
    error instanceof GraphQLError && !!error.extensions && error.extensions.code === 'NOT_FOUND'
