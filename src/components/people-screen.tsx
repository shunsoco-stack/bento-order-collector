"use client";

import { useState, type FormEvent } from "react";
import { deletePerson, savePerson } from "@/lib/people";
import { MAX_NAME_LENGTH, type Person } from "@/lib/types";
import { useCollector } from "./collector-provider";
import { Icon } from "./icons";
import { ConfirmDialog, InlineMessage, PageHeader, Section, Status } from "./ui";

type Draft = { expected: Person | null; name: string; active: boolean };

export function PeopleScreen() {
  const { data, mutate } = useCollector();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [removing, setRemoving] = useState<Person | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const referenced = new Set(data.orders.map((order) => order.personId));

  function edit(person: Person | null) {
    setMessage(null);
    setDraft({ expected: person, name: person?.name ?? "", active: person?.active ?? true });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || saving) return;
    setSaving(true);
    const person = {
      id: draft.expected?.id ?? crypto.randomUUID(),
      name: draft.name,
      active: draft.active,
    };
    const result = await mutate((latest) => savePerson(latest, person, draft.expected));
    setSaving(false);
    if (result.ok) {
      setDraft(null);
      setMessage({ text: "メンバーを保存しました。", error: false });
    } else {
      setMessage({ text: result.message, error: true });
    }
  }

  async function remove(person: Person) {
    setRemoving(null);
    setSaving(true);
    const result = await mutate((latest) => deletePerson(latest, person));
    setSaving(false);
    if (result.ok && draft?.expected?.id === person.id) setDraft(null);
    setMessage(
      result.ok
        ? { text: "メンバーを削除しました。", error: false }
        : { text: result.message, error: true },
    );
  }

  return (
    <div className="stack">
      <PageHeader title="メンバー" description="お弁当の注文を受け付ける人を管理します。">
        <button className="button" type="button" disabled={saving} onClick={() => edit(null)}>
          <Icon name="plus" size={17} />
          メンバーを追加
        </button>
      </PageHeader>
      {draft && (
        <Section title={draft.expected ? "メンバーを編集" : "メンバーを追加"}>
          <form className="stack" onSubmit={save}>
            <div className="fields">
              <label className="field">
                名前
                <input
                  required
                  maxLength={MAX_NAME_LENGTH}
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                />
              </label>
              <label className="field">
                受付状況
                <select
                  value={draft.active ? "active" : "inactive"}
                  onChange={(event) =>
                    setDraft({ ...draft, active: event.target.value === "active" })
                  }
                >
                  <option value="active">受付対象</option>
                  <option value="inactive">受付対象外</option>
                </select>
              </label>
            </div>
            {message && <InlineMessage error={message.error}>{message.text}</InlineMessage>}
            <div className="actions">
              <button className="button" type="submit" disabled={saving}>
                保存する
              </button>
              <button
                className="button secondary"
                type="button"
                disabled={saving}
                onClick={() => {
                  setDraft(null);
                  setMessage(null);
                }}
              >
                キャンセル
              </button>
            </div>
          </form>
        </Section>
      )}
      {!draft && message && <InlineMessage error={message.error}>{message.text}</InlineMessage>}
      <Section
        title="メンバー一覧"
        description="注文履歴がある人は、受付対象外にすることで履歴を保てます。"
      >
        {data.people.length ? (
          <ul className="record-list">
            {data.people.map((person) => (
              <li className="record-row" key={person.id}>
                <div className="record-identity">
                  <span className="person-avatar" aria-hidden="true">
                    {Array.from(person.name)[0]}
                  </span>
                  <strong>{person.name}</strong>
                  <Status tone={person.active ? "good" : "neutral"}>
                    {person.active ? "受付対象" : "受付対象外"}
                  </Status>
                </div>
                <div className="actions">
                  <button
                    className="button secondary small"
                    type="button"
                    disabled={saving}
                    aria-label={`${person.name}を編集`}
                    onClick={() => edit(person)}
                  >
                    編集
                  </button>
                  {!referenced.has(person.id) && (
                    <button
                      className="button secondary small"
                      type="button"
                      disabled={saving}
                      aria-label={`${person.name}を削除`}
                      onClick={() => setRemoving(person)}
                    >
                      削除
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">メンバーを追加すると、注文を受け付けられます。</p>
        )}
      </Section>
      {removing && (
        <ConfirmDialog
          title="メンバーを削除しますか？"
          description={`${removing.name}をメンバー一覧から削除します。`}
          confirmLabel="削除する"
          onCancel={() => setRemoving(null)}
          onConfirm={() => void remove(removing)}
        />
      )}
    </div>
  );
}
