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
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Table = void 0;
var mandarina_1 = require("mandarina");
var UniqueSchemaError_1 = require("mandarina/build/Errors/UniqueSchemaError");
var SchemaInstanceNotFound_1 = require("mandarina/build/Errors/SchemaInstanceNotFound");
var utils_1 = require("mandarina/build/Schema/utils");
var MissingIDTableError_1 = require("mandarina/build/Errors/MissingIDTableError");
var GraphQLErrors_1 = require("mandarina/build/Errors/GraphQLErrors");
var Mandarina_1 = __importDefault(require("../Mandarina"));
var Mutate_1 = require("mandarina/build/Operations/Mutate");
var language_1 = require("graphql/language");
var stringify_object_1 = __importDefault(require("stringify-object"));
var lodash_1 = require("lodash");
var connectTargets_1 = require("./connectTargets");
// import {flatten, unflatten} from "flat";
/**
 *
 * A Table instance is the representation of the one of several of the followings:
 * Physic table in the data base
 * Form
 * List of results
 */
var Table = /** @class */ (function () {
    function Table(schema, tableOptions) {
        var _this = this;
        /**
         * Every record a mutation links through a nested `connect` / `set` must pass the `connectWhere` of its table.
         * Without it a user could attach records it is not allowed to touch (e.g. another family's bank or members)
         * to a record it owns: the schema permissions only check the `id` field of the target, not which record it is.
         * Schemas without `connectWhere` (or `Table.setConnectWhere`) keep the previous behaviour (only the `id`
         * permission). Records created by the same mutation are skipped, since `set` lists them next to the existing
         * ones.
         */
        this.validateConnects = function (args, user, context, operationName) { return __awaiter(_this, void 0, void 0, function () {
            var _a, targets, createdIds, checked, checks, _loop_1, _i, targets_1, target;
            var _this = this;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        _a = (0, connectTargets_1.collectMutationConnectTargets)(this.schema, args), targets = _a.targets, createdIds = _a.createdIds;
                        checked = new Set();
                        checks = [];
                        _loop_1 = function (target) {
                            if ((0, connectTargets_1.isCreatedInSameMutation)(target, createdIds))
                                return "continue";
                            var table = Table.instances[target.type];
                            var connectWhere = (table && table.options.connectWhere) || Table.connectWheres[target.type];
                            if (!connectWhere)
                                return "continue";
                            var where = connectWhere === true
                                ? table && table.options.where && table.options.where(user, 'connect', operationName)
                                : connectWhere(user, operationName);
                            if (!where || (0, lodash_1.isEmpty)(where))
                                return "continue";
                            var key = "".concat(target.type, ":").concat(JSON.stringify(target.where));
                            if (checked.has(key))
                                return "continue";
                            checked.add(key);
                            checks.push((function () { return __awaiter(_this, void 0, void 0, function () {
                                var exists;
                                return __generator(this, function (_a) {
                                    switch (_a.label) {
                                        case 0: return [4 /*yield*/, context.prisma.exists[target.type]({ AND: [target.where, where] })];
                                        case 1:
                                            exists = _a.sent();
                                            if (!exists) {
                                                console.error("connect on ".concat(this.schema.name, ".").concat(target.path, " denied for ").concat(JSON.stringify(target.where)));
                                                throw (0, GraphQLErrors_1.unauthorizedError)("401.5, You are not allowed to connect \"".concat(target.path, "\" on ").concat(this.schema.name), {
                                                    schema: this.schema.name,
                                                    field: target.path,
                                                    action: 'connect'
                                                });
                                            }
                                            return [2 /*return*/];
                                    }
                                });
                            }); })());
                        };
                        for (_i = 0, targets_1 = targets; _i < targets_1.length; _i++) {
                            target = targets_1[_i];
                            _loop_1(target);
                        }
                        return [4 /*yield*/, Promise.all(checks)];
                    case 1:
                        _b.sent();
                        return [2 /*return*/];
                }
            });
        }); };
        this.insertWhereIntoInfo = function (info, user, isSingleMutation, action, operationName) {
            var _a, _b;
            if (isSingleMutation === void 0) { isSingleMutation = false; }
            var field = [];
            var fields = new Set();
            var required = false;
            var allowedVariables = ((_b = (_a = info.fieldNodes[0]) === null || _a === void 0 ? void 0 : _a.arguments) === null || _b === void 0 ? void 0 : _b.map(function (_a) {
                var value = _a.name.value;
                return value;
            })) || [];
            var query = (0, language_1.visit)(info.operation, {
                enter: function (node, key, parent, path, ancestors) {
                    if (node.kind === 'VariableDefinition') {
                        if (!allowedVariables.includes(node === null || node === void 0 ? void 0 : node.variable.name.value)) {
                            return null;
                        }
                    }
                    if (node.kind === 'Field' && ancestors.length === 2 && node !== info.fieldNodes[0]) {
                        return null;
                    }
                    if (node.kind === 'Field' && node.name.value !== '__typename') {
                        field.push(node.name.value);
                        var internalField = field.slice(1).join('.');
                        var table = void 0;
                        if (internalField) {
                            fields.add(internalField);
                            var def = _this.schema.getPathDefinition(internalField);
                            if (def.isTable && def.isArray) {
                                table = Table.instances[def.type];
                            }
                        }
                        else {
                            table = _this;
                        }
                        if (table && table.options.where && (!isSingleMutation && table === _this)) {
                            var where = table.options.where(user, action, operationName);
                            if (!where || (0, lodash_1.isEmpty)(where))
                                return;
                            var clone = (0, Mutate_1.deepClone)(node);
                            var originalWhereObj = clone.arguments ? clone.arguments.find(function (a) { return a.name.value === 'where'; }) : null;
                            var originalWhereString = '';
                            if (originalWhereObj && table === _this) {
                                originalWhereString = (0, language_1.print)(originalWhereObj.value);
                                required = true;
                            }
                            var newWhereString = (0, stringify_object_1.default)(where, { singleQuotes: false });
                            var finalWhereString = originalWhereString ? "{AND:[".concat(originalWhereString, ",").concat(newWhereString, "]}") : newWhereString;
                            if (originalWhereObj) {
                                originalWhereObj.value = (0, language_1.parseValue)(new language_1.Source(finalWhereString));
                            }
                            else {
                                clone.arguments.push({
                                    kind: 'Argument',
                                    name: { kind: 'Name', value: 'where' },
                                    value: (0, language_1.parseValue)(new language_1.Source(finalWhereString))
                                });
                            }
                            return clone;
                        }
                    }
                    return;
                },
                leave: function (node) {
                    if (node.kind === 'Field' && node.name.value !== '__typename') {
                        field.pop();
                    }
                }
            });
            var queryString = (0, language_1.print)(query);
            if (required) {
                queryString = queryString.replace(/\$where: (\w*)Input(,| |\))/, '$where: $1Input!$2');
            }
            return { fields: Array.from(fields), queryString: queryString };
        };
        Table.instances = Table.instances || {};
        this.schema = schema;
        this.name = this.schema.name;
        if (!this.schema.keys.includes('id')) {
            throw new MissingIDTableError_1.MissingIdTableError(this.name);
        }
        if (Table.instances[this.name]) {
            throw new UniqueSchemaError_1.UniqueSchemaError(this.name);
        }
        this.options = __assign({}, tableOptions);
        Table.instances[this.name] = this;
    }
    /**
     * Connect policy for a schema without a Table (see `TableShapeOptions.connectWhere`). Creating a Table only to
     * hold it would also expose its default resolvers and change the generated datamodel. A Table's own
     * `connectWhere` takes precedence.
     */
    Table.setConnectWhere = function (schemaName, connectWhere) {
        Table.connectWheres[schemaName] = connectWhere;
    };
    Table.getInstance = function (name) {
        if (!Table.instances[name]) {
            throw new SchemaInstanceNotFound_1.SchemaInstanceNotFound(name);
        }
        return Table.instances[name];
    };
    Table.prototype.getFields = function () {
        return this.schema.getFields();
    };
    /*
     * It apply the fields permissions policy by action and roles, throw an exception if is not a valid request
     *
     * @param action
     * @param role
     * @param model

    validatePermissions(action: ActionType, role: string | string[] | null | undefined, model: string[] | any): void {
        const fields = this.getFields();
        const allowedFields = Object.keys(this.getSchema(action, role));
        const modelFields = (Array.isArray(model) ? model : Object.keys(model)).filter(f => fields.includes(f));
        const intersection = allowedFields.filter(af => modelFields.includes(af));

        if (modelFields.length > intersection.length) {
            const invalidFields = modelFields.filter(mf => !intersection.includes(mf));
            throw new FieldsPermissionsError(action, invalidFields);
        }
    }
 */
    Table.prototype.shouldHasManyUpdate = function () {
        var fields = this.schema.getFields().filter(function (f) { return f !== 'createdAt' && f !== 'createdAt'; });
        return fields.length > 0;
    };
    //Insert where option in to the query
    // static dotConcat = (a: string | undefined, b: string) => a ? `${a}.${b}` : b;
    Table.prototype.getDefaultActions = function (type) {
        var _this = this;
        // OperationName for query is user or users, for mutation are createUser, updateUser ....
        var operationNames = Object.values(this.schema.names[type]);
        var resultResolvers = {};
        operationNames.forEach(function (operationName) {
            if (!_this.shouldHasManyUpdate())
                return;
            resultResolvers[operationName] = function (_, args, context, info) {
                if (args === void 0) { args = {}; }
                return __awaiter(_this, void 0, void 0, function () {
                    var user, subOperationName, action, result, capitalizedAction, isSingleMutation, _a, queryString, fields, where, finalWhere, exists, data, data;
                    return __generator(this, function (_b) {
                        switch (_b.label) {
                            case 0:
                                context.originalArgs = args;
                                return [4 /*yield*/, Mandarina_1.default.config.getUser(context)];
                            case 1:
                                user = _b.sent();
                                subOperationName = operationName.substr(0, 6);
                                action = (['create', 'update', 'delete'].includes(subOperationName) ? subOperationName : 'read');
                                context.action = action;
                                capitalizedAction = (0, utils_1.capitalize)(action);
                                context.operationName = operationName;
                                return [4 /*yield*/, this.callHook(this.name, 'beforeValidate', _, args, context, info)];
                            case 2:
                                _b.sent();
                                isSingleMutation = operationName === this.schema.names.mutation.update || operationName === this.schema.names.mutation.create;
                                _a = this.insertWhereIntoInfo(info, user, isSingleMutation, action, operationName), queryString = _a.queryString, fields = _a.fields;
                                if (!(type === 'mutation')) return [3 /*break*/, 9];
                                if (!(isSingleMutation && (action === 'update' || action === 'delete'))) return [3 /*break*/, 4];
                                where = this.options.where && this.options.where(user, action, operationName);
                                if (!where) return [3 /*break*/, 4];
                                finalWhere = args.where ? { AND: [args.where, where] } : where;
                                return [4 /*yield*/, context.prisma.exists[this.name](finalWhere)];
                            case 3:
                                exists = (_b.sent());
                                if (!exists) {
                                    // The security `where` stays in the server log, the client only gets a descriptive message
                                    console.error("".concat(action, " on ").concat(this.schema.name, " not found for ").concat(JSON.stringify(finalWhere)));
                                    throw (0, GraphQLErrors_1.notFoundError)("404, ".concat(this.schema.name, " not found or you are not allowed to ").concat(action, " it"), { schema: this.schema.name, action: action });
                                }
                                _b.label = 4;
                            case 4:
                                //VALIDATE IF USER CAN MUTATE THOSE FIELDS
                                this.schema.validateMutation(action, (0, Mutate_1.deepClone)(args), user && user.roles || []);
                                //VALIDATE IF USER CAN LINK THE RECORDS IT CONNECTS (before the hooks: their own connects are trusted)
                                return [4 /*yield*/, this.validateConnects(args, user, context, operationName)];
                            case 5:
                                //VALIDATE IF USER CAN LINK THE RECORDS IT CONNECTS (before the hooks: their own connects are trusted)
                                _b.sent();
                                return [4 /*yield*/, this.callHook(this.name, "before".concat(capitalizedAction), _, args, context, info)];
                            case 6:
                                _b.sent();
                                /*
                                HACK https://github.com/prisma/prisma/issues/4327
                                 */
                                // if (`before${capitalizedAction}` === 'beforeUpdate' || `before${capitalizedAction}` === 'beforeCreate') {
                                //     const flat = flatten(args.data)
                                //     const where = args.where
                                //     let run = false
                                //     let withDeleteMany: any = {}
                                //     let withoutDeleteMany: any = {}
                                //     Object.keys(flat).forEach((key) => {
                                //         if (key.match(/\.deleteMany\.0$/)) {
                                //             run = true
                                //             withDeleteMany[key] = flat[key]
                                //         } else {
                                //             withoutDeleteMany[key] = flat[key]
                                //         }
                                //     })
                                //     if (run) {
                                //         await prismamethod({where, data: unflatten(withdeletemany)}, info);
                                //         args.data = unflatten(withoutDeleteMany)
                                //     }
                                // }
                                this.schema.validateQuery(fields, (user && user.roles) || []);
                                return [4 /*yield*/, context.prisma.request(queryString, args)];
                            case 7:
                                data = (_b.sent());
                                if (data.errors) {
                                    console.error(data.errors);
                                }
                                result = Object.values(data.data)[0];
                                context.result = result;
                                return [4 /*yield*/, this.callHook(this.name, "after".concat(capitalizedAction), _, args, context, info)];
                            case 8:
                                _b.sent();
                                _b.label = 9;
                            case 9:
                                if (!(type === 'query')) return [3 /*break*/, 13];
                                // console.dir(JSON.parse(JSON.stringify(info)),{depth:1})
                                return [4 /*yield*/, this.callHook(this.name, 'beforeQuery', _, args, context, info)];
                            case 10:
                                // console.dir(JSON.parse(JSON.stringify(info)),{depth:1})
                                _b.sent();
                                if (!!info.fieldName.match(/Connection$/)) {
                                    this.schema.validateConnection(user && user.roles || []);
                                }
                                else {
                                    this.schema.validateQuery(fields, user && user.roles || []);
                                }
                                //Validate if the roles is able to read those fields
                                if (operationName === this.schema.names.query.single) {
                                    queryString = queryString.replace(operationName, this.schema.names.query.plural);
                                    queryString = queryString.replace(new RegExp("".concat(this.schema.names.input.where.single, "!?")), this.schema.names.input.where.plural + '!');
                                }
                                return [4 /*yield*/, context.prisma.request(queryString, args)];
                            case 11:
                                data = (_b.sent());
                                if (data.errors) {
                                    console.error(data.errors);
                                }
                                result = Object.values(data.data)[0];
                                if (operationName === this.schema.names.query.single) {
                                    result = data.data[this.schema.names.query.plural];
                                    result = result && result.length === 1 ? result[0] : null;
                                }
                                context.result = result;
                                return [4 /*yield*/, this.callHook(this.name, 'afterQuery', _, args, context, info)];
                            case 12:
                                _b.sent();
                                _b.label = 13;
                            case 13: return [2 /*return*/, result];
                        }
                    });
                });
            };
        });
        return resultResolvers;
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
    Table.prototype.callHook = function (schemaName, name, _, args, context, info) {
        return __awaiter(this, void 0, void 0, function () {
            var prefix, globalHookHandler, hookHandler, fields, schema, _i, fields_1, field, def, inline, operations, table, _a, operations_1, operation, hookName, args2, _b, args2_1, arg2, e_1;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        _c.trys.push([0, 22, , 23]);
                        prefix = '';
                        if (name.indexOf('before') === 0)
                            prefix = 'before';
                        if (name.indexOf('after') === 0)
                            prefix = 'after';
                        globalHookHandler = Table.hooks[name];
                        hookHandler = this.options.hooks && this.options.hooks[name];
                        if (!(args.data && prefix)) return [3 /*break*/, 15];
                        fields = Object.keys(args.data);
                        schema = mandarina_1.Schema.getInstance(schemaName);
                        _i = 0, fields_1 = fields;
                        _c.label = 1;
                    case 1:
                        if (!(_i < fields_1.length)) return [3 /*break*/, 15];
                        field = fields_1[_i];
                        def = schema.getPathDefinition(field);
                        inline = !!(def.table && def.table.relation && def.table.relation.link === 'INLINE');
                        if (!def.isTable) return [3 /*break*/, 14];
                        operations = Object.keys(args.data[field]);
                        if (!Table.instances[def.type]) {
                            //console.warn(`No table for ${def.type} no neasted hooks applied`)
                            return [3 /*break*/, 14];
                        }
                        table = Table.getInstance(def.type);
                        _a = 0, operations_1 = operations;
                        _c.label = 2;
                    case 2:
                        if (!(_a < operations_1.length)) return [3 /*break*/, 14];
                        operation = operations_1[_a];
                        hookName = "".concat(prefix).concat((0, utils_1.capitalize)(operation));
                        args2 = args.data[field][operation];
                        if (!Array.isArray(args2)) return [3 /*break*/, 9];
                        _b = 0, args2_1 = args2;
                        _c.label = 3;
                    case 3:
                        if (!(_b < args2_1.length)) return [3 /*break*/, 8];
                        arg2 = args2_1[_b];
                        if (!inline) return [3 /*break*/, 5];
                        return [4 /*yield*/, table.callHook(def.type, hookName, _, arg2.data ? arg2 : { data: arg2 }, context, info)];
                    case 4:
                        _c.sent();
                        return [3 /*break*/, 7];
                    case 5: return [4 /*yield*/, table.callHook(def.type, hookName, _, arg2.data ? arg2 : { data: arg2 }, context, info)];
                    case 6:
                        _c.sent();
                        _c.label = 7;
                    case 7:
                        _b++;
                        return [3 /*break*/, 3];
                    case 8: return [3 /*break*/, 13];
                    case 9:
                        if (!inline) return [3 /*break*/, 11];
                        return [4 /*yield*/, table.callHook(def.type, hookName, _, args2.data ? args2 : { data: args2 }, context, info)];
                    case 10:
                        _c.sent();
                        return [3 /*break*/, 13];
                    case 11: return [4 /*yield*/, table.callHook(def.type, hookName, _, args2.data ? args2 : { data: args2 }, context, info)];
                    case 12:
                        _c.sent();
                        _c.label = 13;
                    case 13:
                        _a++;
                        return [3 /*break*/, 2];
                    case 14:
                        _i++;
                        return [3 /*break*/, 1];
                    case 15:
                        if (!(globalHookHandler && prefix === 'before')) return [3 /*break*/, 17];
                        context.schemaName = schemaName;
                        context.name = name;
                        return [4 /*yield*/, globalHookHandler(_, args, context, info)];
                    case 16:
                        _c.sent();
                        _c.label = 17;
                    case 17:
                        if (!hookHandler) return [3 /*break*/, 19];
                        return [4 /*yield*/, hookHandler(_, args, context, info)];
                    case 18:
                        _c.sent();
                        _c.label = 19;
                    case 19:
                        if (!(globalHookHandler && prefix === 'after')) return [3 /*break*/, 21];
                        context.schemaName = schemaName;
                        context.name = name;
                        return [4 /*yield*/, globalHookHandler(_, args, context, info)];
                    case 20:
                        _c.sent();
                        _c.label = 21;
                    case 21: return [3 /*break*/, 23];
                    case 22:
                        e_1 = _c.sent();
                        console.error("Error executing hook: \"".concat(name, "\" in Table: ").concat(schemaName, "\""));
                        console.error(e_1);
                        throw e_1;
                    case 23: return [2 /*return*/];
                }
            });
        });
    };
    Table.hooks = {};
    // connect policies of schemas that have no Table (sub schemas embedded in a table, e.g. a family's bank)
    Table.connectWheres = {};
    Table.setGlobalHooks = function (hooks) {
        Table.hooks = hooks;
    };
    return Table;
}());
exports.Table = Table;
// let time = new Date().getTime()
// export function bm(description = '',...args:any) {
//     description && console.info(description,...args, new Date().getTime() - time)
//     time = new Date().getTime()
//
// }
//# sourceMappingURL=Table.js.map