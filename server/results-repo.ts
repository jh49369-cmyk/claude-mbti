import "server-only";
/**
 * 결과 저장소 (PRD F-12, 7.2). 기기(익명 ID)마다 한 행을 두고, 다시 하면 덮어쓰며 응시 횟수를 올린다.
 * - Supabase 환경 변수가 있으면 DB (supabase/migrations의 record_result, type_counts 함수)
 * - 없고 개발 서버면 메모리 (서버를 끄면 사라짐)
 * - 없고 운영 서버면 null → API가 503
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabase } from "@/server/db";
import type { Scores, TypeCode } from "@/lib/types";

export type ResultRecord = {
  anonId: string;
  type: TypeCode;
  scores: Scores;
  answers: string;
  version: number;
};

export type ResultsRepo = {
  kind: "supabase" | "memory";
  record(result: ResultRecord): Promise<void>;
  countByType(): Promise<Record<string, number>>;
};

function supabaseRepo(db: SupabaseClient): ResultsRepo {
  return {
    kind: "supabase",
    async record(r) {
      const { error } = await db.rpc("record_result", {
        p_anon_id: r.anonId,
        p_type: r.type,
        p_score_ei: r.scores[0],
        p_score_sn: r.scores[1],
        p_score_tf: r.scores[2],
        p_score_jp: r.scores[3],
        p_answers: r.answers,
        p_version: r.version,
      });
      if (error) throw new Error(`record_result 실패: ${error.message}`);
    },
    async countByType() {
      const { data, error } = await db.rpc("type_counts");
      if (error) throw new Error(`type_counts 실패: ${error.message}`);
      const rows: unknown = data;
      const counts: Record<string, number> = {};
      if (Array.isArray(rows)) {
        for (const row of rows) {
          const { type, n } = (row ?? {}) as { type?: unknown; n?: unknown };
          if (typeof type === "string") counts[type] = Number(n) || 0;
        }
      }
      return counts;
    },
  };
}

type MemoryRow = ResultRecord & { takeCount: number };
const memory = globalThis as typeof globalThis & { __mbtiMemoryResults?: Map<string, MemoryRow> };

function memoryRepo(): ResultsRepo {
  memory.__mbtiMemoryResults ??= new Map();
  const rows = memory.__mbtiMemoryResults;
  return {
    kind: "memory",
    async record(r) {
      const previous = rows.get(r.anonId);
      rows.set(r.anonId, { ...r, takeCount: (previous?.takeCount ?? 0) + 1 });
    },
    async countByType() {
      const counts: Record<string, number> = {};
      for (const row of rows.values()) counts[row.type] = (counts[row.type] ?? 0) + 1;
      return counts;
    },
  };
}

export function getResultsRepo(): ResultsRepo | null {
  const db = getSupabase();
  if (db) return supabaseRepo(db);
  if (process.env.NODE_ENV !== "production") return memoryRepo();
  return null;
}
