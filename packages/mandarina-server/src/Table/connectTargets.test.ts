import {beforeEach, describe, expect, jest, test} from "@jest/globals";
import {Schema} from "mandarina";
import {Table} from "./Table";
import {collectMutationConnectTargets} from "./connectTargets";

const open = {read: ['everybody'], create: ['everybody'], update: ['everybody'], delete: ['everybody']}

new Schema({
    id: {type: String, permissions: open},
    email: {type: String, permissions: open},
}, {name: 'CTUser', permissions: open})
new Schema({
    id: {type: String, permissions: open},
    name: {type: String, permissions: open},
    user: {type: 'CTUser', permissions: open},
}, {name: 'CTMember', permissions: open})
new Schema({
    id: {type: String, permissions: open},
    beds: {type: Number, permissions: open},
}, {name: 'CTBedroom', permissions: open})
new Schema({
    id: {type: String, permissions: open},
    name: {type: String, permissions: open},
}, {name: 'CTBank', permissions: open})
const Home = new Schema({
    id: {type: String, permissions: open},
    notes: {type: String, permissions: open},
    tags: {type: [String], permissions: open},
    members: {type: ['CTMember'], permissions: open},
    bedrooms: {type: ['CTBedroom'], permissions: open},
    bank: {type: 'CTBank', permissions: open},
    referredBy: {type: 'CTHome', permissions: open},
}, {name: 'CTHome', permissions: open})

const OWN = 'own-user'
// a record belongs to the user when its id starts with "own"
const ownerWhere = (user: any) => user?.roles.includes('role_family') ? {owner: user.id} : undefined
new Table(Home, {where: (user, action) => action === 'connect' ? ownerWhere(user) : undefined, connectWhere: true})
const homeTable = Table.getInstance('CTHome')
new Table(Schema.getInstance('CTBedroom'), {where: ownerWhere, connectWhere: true})
// CTBank has no Table: its policy is registered on its own
Table.setConnectWhere('CTBank', (user) => ownerWhere(user))
new Table(Schema.getInstance('CTMember'), {where: ownerWhere, connectWhere: true})
// CTUser has a table but did not opt in: connects to it are not checked
new Table(Schema.getInstance('CTUser'), {where: () => ({id: 'nobody'})})

const exists = jest.fn(async ({AND: [target]}: any) => Object.values(target).every((v: any) => typeof v === 'string' && v.startsWith('own')))
const context: any = {prisma: {exists: new Proxy({}, {get: () => exists})}}
const family = {id: OWN, roles: ['role_family']}
const staff = {id: 'staff', roles: ['role_staff']}
const check = (args: any, user: any = family) => homeTable.validateConnects(args, user, context, 'updateCTHome')

beforeEach(() => {
    exists.mockClear()
})

describe('collectMutationConnectTargets', () => {
    test('finds connect and set at any depth, ignores scalar list set', () => {
        const {targets, createdIds} = collectMutationConnectTargets(Home, {
            where: {id: 'h'},
            data: {
                tags: {set: ['a']},
                bank: {connect: {id: 'b1'}},
                bedrooms: {set: [{id: 'bed1'}, {id: 'new-bed'}], create: [{id: 'new-bed', beds: 1}]},
                members: {
                    update: [{where: {id: 'm1'}, data: {user: {connect: {email: 'x@x.com'}}}}],
                    create: [{name: 'kid', user: {connect: {id: 'u2'}}}],
                },
                referredBy: {upsert: {create: {bank: {connect: {id: 'b2'}}}, update: {bank: {connect: {id: 'b3'}}}}},
            }
        })
        expect(targets.map(t => `${t.path}:${JSON.stringify(t.where)}`)).toEqual([
            'bank:{"id":"b1"}',
            'bedrooms:{"id":"bed1"}',
            'bedrooms:{"id":"new-bed"}',
            'members.user:{"email":"x@x.com"}',
            'members.user:{"id":"u2"}',
            'referredBy.bank:{"id":"b2"}',
            'referredBy.bank:{"id":"b3"}',
        ])
        expect(Array.from(createdIds)).toEqual(['new-bed'])
    })

    test('single relation update recurses into its data', () => {
        const {targets} = collectMutationConnectTargets(Home, {data: {referredBy: {update: {bank: {connect: {id: 'b'}}}}}})
        expect(targets).toEqual([{type: 'CTBank', where: {id: 'b'}, path: 'referredBy.bank'}])
    })
})

describe('Table.validateConnects', () => {
    test('rejects connecting a record that does not pass connectWhere', async () => {
        await expect(check({data: {bank: {connect: {id: 'other-bank'}}}})).rejects.toThrow(/401\.5.*"bank"/)
        await expect(check({data: {bedrooms: {connect: [{id: 'other-bed'}]}}})).rejects.toThrow(/401\.5.*"bedrooms"/)
        await expect(check({data: {bedrooms: {set: [{id: 'own-bed'}, {id: 'other-bed'}]}}})).rejects.toThrow(/401\.5/)
        await expect(check({data: {referredBy: {connect: {id: 'other-home'}}}})).rejects.toThrow(/401\.5.*"referredBy"/)
        await expect(check({data: {members: {update: [{where: {id: 'own-m'}, data: {}}], connect: [{id: 'other-m'}]}}})).rejects.toThrow(/401\.5.*"members"/)
    })

    test('checks the target together with the filter', async () => {
        await check({data: {bank: {connect: {id: 'own-bank'}}}})
        expect(exists).toHaveBeenCalledWith({AND: [{id: 'own-bank'}, {owner: OWN}]})
    })

    test('allows own records and records created by the same mutation', async () => {
        await expect(check({
            data: {
                bank: {connect: {id: 'own-bank'}},
                bedrooms: {set: [{id: 'own-bed'}, {id: 'new-bed'}], create: [{id: 'new-bed', beds: 2}]},
            }
        })).resolves.toBeUndefined()
        expect(exists).toHaveBeenCalledTimes(2)
    })

    test('skips tables without connectWhere and users the filter does not restrict', async () => {
        await expect(check({data: {members: {create: [{name: 'a', user: {connect: {id: 'any-user'}}}]}}})).resolves.toBeUndefined()
        await expect(check({data: {bank: {connect: {id: 'other-bank'}}}}, staff)).resolves.toBeUndefined()
        expect(exists).not.toHaveBeenCalled()
    })

    test('where receives the connect action', async () => {
        // CTHome.where only filters on connect, so a family can not link another home
        await expect(check({data: {referredBy: {connect: {id: 'own-home'}}}})).resolves.toBeUndefined()
        expect(exists).toHaveBeenCalledWith({AND: [{id: 'own-home'}, {owner: OWN}]})
    })
})
