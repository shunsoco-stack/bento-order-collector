import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/ui";

export const metadata: Metadata = { title: "このデモについて" };

export default function AboutPage() {
  return (
    <div className="stack">
      <PageHeader title="このデモについて" />
      <Section title="お弁当とりまとめ">
        <p>
          小さな職場でお弁当の注文を集め、仕出し先に伝える数量をまとめ、代金の受け取りを記録するためのデモです。
        </p>
      </Section>
      <Section title="デモデータと保存先">
        <div className="stack">
          <p>デモ用の架空データです。事業所名、仕出し先、メンバー名は架空の例です。</p>
          <p>
            注文や設定は、このブラウザーのローカルストレージに保存されます。端末やブラウザーを変えるときは、バックアップ画面から
            JSON ファイルを書き出して移せます。
          </p>
          <p>日付と締切は日本時間で表示します。</p>
        </div>
      </Section>
      <Section title="作者">
        <p>きんじょー</p>
      </Section>
    </div>
  );
}
