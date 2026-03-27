import Dexie, { type EntityTable } from 'dexie'
import type { SearchHistoryRecord, ResultCacheRecord, ParamTemplate } from '@/types/entity'

const db = new Dexie('BridgerSearchDB') as Dexie & {
  searchHistory: EntityTable<SearchHistoryRecord, 'id'>
  resultCache: EntityTable<ResultCacheRecord, 'searchId'>
  paramTemplates: EntityTable<ParamTemplate, 'id'>
}

db.version(1).stores({
  searchHistory: '++id, createdAt, mode',
  resultCache: 'searchId',
  paramTemplates: '++id, name',
})

export { db }
