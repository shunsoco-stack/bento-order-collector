"use client";

import { useState, type FormEvent } from "react";
import { saveMenu, saveShop } from "@/lib/menus";
import { MAX_NAME_LENGTH, MAX_PRICE, type MenuItem } from "@/lib/types";
import { useCollector } from "./collector-provider";
import { Icon } from "./icons";
import { InlineMessage, PageHeader, Section, Status, yen } from "./ui";

type MenuDraft = {
  expected: MenuItem | null;
  name: string;
  category: MenuItem["category"];
  price: string;
  active: boolean;
};
type Shop = { shopName: string; defaultCutoff: string };

export function MenusScreen() {
  const { data, mutate } = useCollector();
  const [menu, setMenu] = useState<MenuDraft | null>(null);
  const [shop, setShop] = useState<{ expected: Shop; draft: Shop } | null>(null);
  const [message, setMessage] = useState<{
    text: string;
    error: boolean;
    target: "shop" | "menu";
  } | null>(null);
  const [saving, setSaving] = useState(false);

  function openMenu(item: MenuItem | null) {
    setMessage(null);
    setMenu({
      expected: item,
      name: item?.name ?? "",
      category: item?.category ?? "bento",
      price: item ? String(item.price) : "",
      active: item?.active ?? true,
    });
  }

  function openShop() {
    setMessage(null);
    const expected = { shopName: data.shopName, defaultCutoff: data.defaultCutoff };
    setShop({ expected, draft: expected });
  }

  async function submitMenu(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!menu || saving) return;
    setSaving(true);
    const item = {
      id: menu.expected?.id ?? crypto.randomUUID(),
      name: menu.name,
      category: menu.category,
      price: Number(menu.price),
      active: menu.active,
    };
    const result = await mutate((latest) => saveMenu(latest, item, menu.expected));
    setSaving(false);
    if (result.ok) setMenu(null);
    setMessage({
      text: result.ok ? "品目を保存しました。" : result.message,
      error: !result.ok,
      target: "menu",
    });
  }

  async function submitShop(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!shop || saving) return;
    setSaving(true);
    const result = await mutate((latest, now) => saveShop(latest, shop.draft, shop.expected, now));
    setSaving(false);
    if (result.ok) setShop(null);
    setMessage({
      text: result.ok ? "仕出し先と既定の締切を保存しました。" : result.message,
      error: !result.ok,
      target: "shop",
    });
  }

  return (
    <div className="stack">
      <PageHeader title="メニュー" description="仕出し先と、新しい注文で選べる品目を管理します。">
        <button className="button" type="button" disabled={saving} onClick={() => openMenu(null)}>
          <Icon name="plus" size={17} />
          品目を追加
        </button>
      </PageHeader>
      <Section
        title="仕出し先"
        actions={
          !shop && (
            <button className="button secondary" type="button" disabled={saving} onClick={openShop}>
              設定を編集
            </button>
          )
        }
      >
        {shop ? (
          <form className="stack" onSubmit={submitShop}>
            <div className="fields">
              <label className="field">
                仕出し先の名前
                <input
                  required
                  maxLength={MAX_NAME_LENGTH}
                  value={shop.draft.shopName}
                  onChange={(event) =>
                    setShop({ ...shop, draft: { ...shop.draft, shopName: event.target.value } })
                  }
                />
              </label>
              <label className="field">
                既定の締切（日本時間）
                <input
                  type="time"
                  required
                  value={shop.draft.defaultCutoff}
                  onChange={(event) =>
                    setShop({
                      ...shop,
                      draft: { ...shop.draft, defaultCutoff: event.target.value },
                    })
                  }
                />
              </label>
            </div>
            <div className="actions">
              <button className="button" type="submit" disabled={saving}>
                保存する
              </button>
              <button
                className="button secondary"
                type="button"
                disabled={saving}
                onClick={() => {
                  setShop(null);
                  setMessage(null);
                }}
              >
                キャンセル
              </button>
            </div>
          </form>
        ) : (
          <div className="day-information">
            <strong>{data.shopName}</strong>
            <Status>既定の締切 {data.defaultCutoff}</Status>
          </div>
        )}
        {message?.target === "shop" && (
          <InlineMessage error={message.error}>{message.text}</InlineMessage>
        )}
      </Section>

      {menu && (
        <Section title={menu.expected ? "品目を編集" : "品目を追加"}>
          <form className="stack" onSubmit={submitMenu}>
            <div className="fields">
              <label className="field">
                品目名
                <input
                  required
                  maxLength={MAX_NAME_LENGTH}
                  value={menu.name}
                  onChange={(event) => setMenu({ ...menu, name: event.target.value })}
                />
              </label>
              <label className="field">
                種類
                <select
                  value={menu.category}
                  onChange={(event) =>
                    setMenu({ ...menu, category: event.target.value === "side" ? "side" : "bento" })
                  }
                >
                  <option value="bento">弁当</option>
                  <option value="side">サイド</option>
                </select>
              </label>
              <label className="field">
                税込価格（円）
                <input
                  type="number"
                  inputMode="numeric"
                  required
                  min={0}
                  max={MAX_PRICE}
                  step={1}
                  value={menu.price}
                  onChange={(event) => setMenu({ ...menu, price: event.target.value })}
                />
              </label>
              <label className="field">
                販売状況
                <select
                  value={menu.active ? "active" : "inactive"}
                  onChange={(event) =>
                    setMenu({ ...menu, active: event.target.value === "active" })
                  }
                >
                  <option value="active">販売中</option>
                  <option value="inactive">販売終了</option>
                </select>
              </label>
            </div>
            {message?.target === "menu" && (
              <InlineMessage error={message.error}>{message.text}</InlineMessage>
            )}
            <div className="actions">
              <button className="button" type="submit" disabled={saving}>
                保存する
              </button>
              <button
                className="button secondary"
                type="button"
                disabled={saving}
                onClick={() => {
                  setMenu(null);
                  setMessage(null);
                }}
              >
                キャンセル
              </button>
            </div>
          </form>
        </Section>
      )}
      {!menu && message?.target === "menu" && (
        <InlineMessage error={message.error}>{message.text}</InlineMessage>
      )}
      <Section
        title="品目一覧"
        description="品目名や価格を変更しても、保存済みの注文には注文時の情報が残ります。"
      >
        {data.menus.length ? (
          <ul className="record-list">
            {data.menus.map((item) => (
              <li className="record-row" key={item.id}>
                <div className="record-identity">
                  <span className="person-avatar" aria-hidden="true">
                    <Icon name="menu" size={19} />
                  </span>
                  <div>
                    <strong>{item.name}</strong>
                    <p className="muted">
                      {item.category === "bento" ? "弁当" : "サイド"} ・ {yen(item.price)}
                    </p>
                  </div>
                  <Status tone={item.active ? "good" : "neutral"}>
                    {item.active ? "販売中" : "販売終了"}
                  </Status>
                </div>
                <button
                  className="button secondary small"
                  type="button"
                  disabled={saving}
                  aria-label={`${item.name}を編集`}
                  onClick={() => openMenu(item)}
                >
                  編集
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">注文を受け付ける品目を追加してください。</p>
        )}
      </Section>
    </div>
  );
}
