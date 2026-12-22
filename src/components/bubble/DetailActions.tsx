"use client";

import { useEffect, useRef, useState } from "react";
import type { RowActionData } from "@/lib/watch";
import { RowActions } from "./RowActions";

/**
 * 접힌 순위표 행의 「바로 할 일」 지연 마운트 래퍼(v11).
 * 행이 실제로 펼쳐졌을 때만 RowActions(제목 3안·주목 저장·.ics)를 렌더해 첫 HTML/RSC 페이로드를 가볍게 유지한다.
 * (v10.1에서는 RowDetail 전체가 클라이언트 컴포넌트였는데, v11에서 RowDetail을 서버 컴포넌트로 바꾸고
 *  이 작은 래퍼만 클라이언트로 남겨 첫 HTML을 대폭 줄였다.)
 */
export function DetailActions({ data, nextBasisDate }: { data: RowActionData; nextBasisDate: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const details = rootRef.current?.closest("details");
    if (!details) return;
    const sync = () => setOpen(details.hasAttribute("open"));
    sync();
    details.addEventListener("toggle", sync);
    return () => details.removeEventListener("toggle", sync);
  }, []);

  return (
    <div ref={rootRef}>
      {open && <RowActions data={data} variant="detail" nextBasisDate={nextBasisDate} />}
    </div>
  );
}
