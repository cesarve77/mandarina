"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isCreatedInSameMutation = exports.collectMutationConnectTargets = exports.collectConnectTargets = void 0;
var mandarina_1 = require("mandarina");
var asArray = function (value) { return value === undefined || value === null ? [] : Array.isArray(value) ? value : [value]; };
var isObject = function (value) { return typeof value === 'object' && value !== null && !Array.isArray(value); };
/**
 * Walk a mutation `data` object and collect every record it links through `connect` / `set`, at any depth
 * (inside nested `create`, `update` and `upsert` too). Scalar list `set` (e.g. `roles: {set: [...]}`) is not a
 * relation and is ignored.
 */
var collectConnectTargets = function (schema, data, path, result) {
    if (path === void 0) { path = ''; }
    if (result === void 0) { result = {
        targets: [],
        createdIds: new Set()
    }; }
    if (!isObject(data))
        return result;
    var _loop_1 = function (field) {
        var def = void 0;
        try {
            def = schema.getPathDefinition(field);
        }
        catch (e) {
            return "continue";
        }
        if (!def || !def.isTable)
            return "continue";
        var operations = data[field];
        if (!isObject(operations))
            return "continue";
        var type = def.type;
        var isArray = !!def.isArray;
        var target = mandarina_1.Schema.getInstance(type);
        var fieldPath = path ? "".concat(path, ".").concat(field) : field;
        for (var _b = 0, _c = Object.keys(operations); _b < _c.length; _b++) {
            var operation = _c[_b];
            var value = operations[operation];
            switch (operation) {
                case 'connect':
                case 'set':
                    asArray(value).forEach(function (where) {
                        if (isObject(where))
                            result.targets.push({ type: type, where: where, path: fieldPath });
                    });
                    break;
                case 'create':
                    asArray(value).forEach(function (item) {
                        if (isObject(item) && typeof item.id === 'string')
                            result.createdIds.add(item.id);
                        (0, exports.collectConnectTargets)(target, item, fieldPath, result);
                    });
                    break;
                case 'update':
                    // a list relation sends [{where, data}], a single relation sends the data itself
                    asArray(value).forEach(function (item) { return (0, exports.collectConnectTargets)(target, isArray ? item === null || item === void 0 ? void 0 : item.data : item, fieldPath, result); });
                    break;
                case 'upsert':
                    asArray(value).forEach(function (item) {
                        if (isObject(item === null || item === void 0 ? void 0 : item.create) && typeof item.create.id === 'string')
                            result.createdIds.add(item.create.id);
                        (0, exports.collectConnectTargets)(target, item === null || item === void 0 ? void 0 : item.create, fieldPath, result);
                        (0, exports.collectConnectTargets)(target, item === null || item === void 0 ? void 0 : item.update, fieldPath, result);
                    });
                    break;
            }
        }
    };
    for (var _i = 0, _a = Object.keys(data); _i < _a.length; _i++) {
        var field = _a[_i];
        _loop_1(field);
    }
    return result;
};
exports.collectConnectTargets = collectConnectTargets;
/** Collect the connect targets of the arguments of a root mutation (create / update / upsert / updateMany). */
var collectMutationConnectTargets = function (schema, args) {
    var result = { targets: [], createdIds: new Set() };
    if (!isObject(args))
        return result;
    if (isObject(args.create) && typeof args.create.id === 'string')
        result.createdIds.add(args.create.id);
    if (isObject(args.data) && typeof args.data.id === 'string')
        result.createdIds.add(args.data.id);
    (0, exports.collectConnectTargets)(schema, args.data, '', result);
    (0, exports.collectConnectTargets)(schema, args.create, '', result);
    (0, exports.collectConnectTargets)(schema, args.update, '', result);
    return result;
};
exports.collectMutationConnectTargets = collectMutationConnectTargets;
/** A target that only names a record created by the same mutation needs no check. */
var isCreatedInSameMutation = function (target, createdIds) {
    var keys = Object.keys(target.where);
    return keys.length === 1 && keys[0] === 'id' && createdIds.has(target.where.id);
};
exports.isCreatedInSameMutation = isCreatedInSameMutation;
//# sourceMappingURL=connectTargets.js.map