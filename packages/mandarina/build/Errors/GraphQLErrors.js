"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isNotFoundError = exports.isUnauthorizedError = exports.notFoundError = exports.unauthorizedError = exports.createGraphQLError = void 0;
var graphql_1 = require("graphql");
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
var createGraphQLError = function (message, code, extensions) {
    if (extensions === void 0) { extensions = {}; }
    return new graphql_1.GraphQLError(message, { extensions: __assign({ code: code }, extensions) });
};
exports.createGraphQLError = createGraphQLError;
/**
 * Permission denied (401). The message keeps the "401" prefix because clients
 * (apollo `onError` links) match on it.
 */
var unauthorizedError = function (message, extensions) {
    return (0, exports.createGraphQLError)(message, 'UNAUTHORIZED', extensions);
};
exports.unauthorizedError = unauthorizedError;
/**
 * The record does not exist, or the row level security (`Table.options.where`) hides it (404).
 */
var notFoundError = function (message, extensions) {
    return (0, exports.createGraphQLError)(message, 'NOT_FOUND', extensions);
};
exports.notFoundError = notFoundError;
var isUnauthorizedError = function (error) {
    return error instanceof graphql_1.GraphQLError && !!error.extensions && error.extensions.code === 'UNAUTHORIZED';
};
exports.isUnauthorizedError = isUnauthorizedError;
var isNotFoundError = function (error) {
    return error instanceof graphql_1.GraphQLError && !!error.extensions && error.extensions.code === 'NOT_FOUND';
};
exports.isNotFoundError = isNotFoundError;
//# sourceMappingURL=GraphQLErrors.js.map