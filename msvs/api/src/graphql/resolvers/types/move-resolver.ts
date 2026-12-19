import { getLogger } from 'log4js'

import {
  Faction,
  GameUnit,
  Leader,
  Move,
  MoveReasonType,
  GameUnitOrigin,
  User,
  Unit,
} from '@gwent-oss/graphql-schema/resolver-typings'
import FactionResolver from './faction-resolver.js'
import GameUnitResolver from './game-unit-resolver.js'
import ImpactResolver from './impact-resolver.js'
import LeaderResolver from './leader-resolver.js'
import {
  MoveDbObject,
  MoveFactionDbObject,
  MoveLeaderDbObject,
  MovePassDbObject,
  MoveUnitDbObject,
} from '@gwent-oss/graphql-schema/database-typings'
import { MoveType } from '@gwent-oss/graphql-schema'
import ResolverUtil from '../resolver-util.js'

/**
 * A class to convert Move database objects to their GraphQL equivalent.
 */
export default class MoveResolver {
  private static logger = getLogger('MoveResolver')

  /**
   * Converts a single Move database object to a single Move GraphQL object.
   *
   * @param config The configuration used to resolve the Move.
   * @param config.move The database object to resolve to its GraphQL type.
   * @param config.leader An optional pre-resolved Leader. If not specified, will retreive the Leader from the database to resolve.
   * @param config.faction An optional pre-resolved Faction. If not specified, will retreive the Faction from the database to resolve.
   * @param config.units An optional pre-resolved Units. If not specified, will retreive the Units from the database to resolve.
   * @param config.users An optional pre-resolved Users. If not specified, will retreive the Users from the database to resolve.
   * @returns The resolved Move object matching its GraphQL schema definition.
   * @throws {Error} if the move type is invalid.
   */
  static async fromObject({
    move,
    leader,
    faction,
    units,
    users,
  }: {
    move: MoveDbObject
    leader?: Leader
    faction?: Faction
    units?: Unit[]
    users?: User[]
  }): Promise<Move> {
    if (move.type === MoveType.Faction) {
      const factionMove = move as MoveFactionDbObject
      const { units: resolvedUnits, users: resolvedUsers } = await ResolverUtil.resolveUsersAndUnits({
        moves: [factionMove],
        presolvedUnits: units,
        presolvedUsers: users,
      })
      return {
        created: factionMove.created,
        faction:
          faction ||
          (await FactionResolver.fromId({
            id: factionMove.faction,
          })),
        impacts: await ImpactResolver.fromArray({
          impacts: factionMove.impacts,
          units: resolvedUnits,
          users: resolvedUsers,
        }),
        __typename: 'MoveFaction',
      }
    }
    if (move.type === MoveType.Leader) {
      const leaderMove = move as MoveLeaderDbObject
      const { units: resolvedUnits, users: resolvedUsers } = await ResolverUtil.resolveUsersAndUnits({
        moves: [leaderMove],
        presolvedUnits: units,
        presolvedUsers: users,
      })
      return {
        created: leaderMove.created,
        leader:
          leader ||
          (await LeaderResolver.fromId({
            id: leaderMove.leader,
          })),
        impacts: await ImpactResolver.fromArray({
          impacts: leaderMove.impacts,
          units: resolvedUnits,
          users: resolvedUsers,
        }),
        __typename: 'MoveLeader',
      }
    } else if (move.type === MoveType.Pass) {
      const passMove = move as MovePassDbObject
      return {
        created: passMove.created,
        __typename: 'MovePass',
      }
    } else if (move.type === MoveType.Unit) {
      const unitMove = move as MoveUnitDbObject
      const { units: resolvedUnits, users: resolvedUsers } = await ResolverUtil.resolveUsersAndUnits({
        moves: [unitMove],
        presolvedUnits: units,
        presolvedUsers: users,
      })
      const unitForMove = resolvedUnits.find((unit) => unit.id === unitMove.unit.unit.toString())
      if (!unitForMove) {
        throw Error(`Could not find move unit "${unitMove.unit.unit}"`)
      }
      let resolvedReasonGameUnit: GameUnit | undefined = undefined
      if (unitMove.reason.unit) {
        const reasonUnit = resolvedUnits.find((unit) => unit.id === unitMove.reason.unit?.unit.toString())
        if (!reasonUnit) {
          throw Error(`Could not find reason unit "${unitMove.reason.unit?.unit}"`)
        }
        resolvedReasonGameUnit = await GameUnitResolver.fromObject({
          gameUnit: unitMove.reason.unit,
          unit: reasonUnit,
        })
      }
      let resolvedSourceUser: User | undefined = undefined
      if (unitMove.source.user) {
        resolvedSourceUser = resolvedUsers.find((user) => user.id === unitMove.source.user?.toString())
        if (!resolvedSourceUser) {
          throw Error(`Could not find source user "${unitMove.source.user}"`)
        }
      }
      let resolvedTargetUser: User | undefined = undefined
      if (unitMove.target) {
        resolvedTargetUser = resolvedUsers.find((user) => user.id === unitMove.target?.toString())
        if (!resolvedTargetUser) {
          throw Error(`Could not find target user "${unitMove.target}"`)
        }
      }
      return {
        created: unitMove.created,
        unit: await GameUnitResolver.fromObject({
          gameUnit: unitMove.unit,
          unit: unitForMove,
        }),
        impacts: await ImpactResolver.fromArray({
          impacts: unitMove.impacts,
          units: resolvedUnits,
          users: resolvedUsers,
        }),
        reason: {
          type: unitMove.reason.type as MoveReasonType,
          unit: resolvedReasonGameUnit,
        },
        source: {
          origin: unitMove.source.origin as GameUnitOrigin,
          user: resolvedSourceUser,
        },
        target: resolvedTargetUser,
        __typename: 'MoveUnit',
      }
    }
    throw Error(`Invalid Move type "${move.type}".`)
  }

  /**
   * Converts an array of Move database objects to an array of Move GraphQL objects.
   *
   * @param config The configuration used to convert the array.
   * @param config.moves The array of Move database objects to convert.
   * @param config.units An optional pre-resolved Units. If not specified, will retreive the Units from the database to resolve.
   * @param config.users An optional pre-resolved Users. If not specified, will retreive the Users from the database to resolve.
   * @returns The resolved Move array matching the GraphQL schema definition.
   */
  static async fromArray({
    moves,
    units,
    users,
  }: {
    moves: MoveDbObject[]
    units?: Unit[]
    users?: User[]
  }): Promise<Move[]> {
    if (moves.length === 0) {
      return []
    }

    const { units: resolvedUnits, users: resolvedUsers } = await ResolverUtil.resolveUsersAndUnits({
      moves,
      presolvedUnits: units,
      presolvedUsers: users,
    })

    const leaderIds: string[] = []
    const factionIds: string[] = []
    for (const move of moves) {
      if (move.type === MoveType.Leader) {
        const leaderMove = move as MoveLeaderDbObject
        const leaderId = leaderMove.leader.toString()
        if (!leaderIds.includes(leaderId)) {
          leaderIds.push(leaderId)
        }
      } else if (move.type === MoveType.Faction) {
        const factionMove = move as MoveFactionDbObject
        const factionId = factionMove.faction.toString()
        if (!factionIds.includes(factionId)) {
          factionIds.push(factionId)
        }
      }
    }
    const resolvedLeaders = await LeaderResolver.fromIds({
      ids: leaderIds,
    })
    const resolvedFactions = await FactionResolver.fromIds({
      ids: factionIds,
    })

    const resolvedMoves: Move[] = []
    for (const move of moves) {
      let leader: Leader | undefined = undefined
      let faction: Faction | undefined = undefined
      if (move.type === MoveType.Leader) {
        const leaderMove = move as MoveLeaderDbObject
        leader = resolvedLeaders.find((leader) => leader.id === leaderMove.leader.toString())
        if (!leader) {
          const message = `Could not find move leader "${leaderMove.leader}"`
          MoveResolver.logger.error(`${message}, move: "${JSON.stringify(move)}"`)
          throw Error(`${message}.`)
        }
      } else if (move.type === MoveType.Faction) {
        const factionMove = move as MoveFactionDbObject
        faction = resolvedFactions.find((faction) => faction.id === factionMove.faction.toString())
        if (!faction) {
          const message = `Could not find move faction "${factionMove.faction}"`
          MoveResolver.logger.error(`${message}, move: "${JSON.stringify(move)}"`)
          throw Error(`${message}.`)
        }
      }
      resolvedMoves.push(
        await MoveResolver.fromObject({
          move,
          leader,
          faction,
          units: resolvedUnits,
          users: resolvedUsers,
        })
      )
    }
    return resolvedMoves
  }
}
