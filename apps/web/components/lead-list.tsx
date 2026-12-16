"use client";

import { ArrowUpRight, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { leads, stageTone, stages } from "@/lib/fixtures";

export function LeadList() {
  const [query, setQuery] = useState("");
  const results = leads.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <section className="panel lead-list" aria-label="Daftar prospek">
      <label className="search-field">
        <Search size={18} aria-hidden="true" />
        <span className="sr-only">Cari nama prospek</span>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama prospek" />
      </label>
      <p className="result-count" role="status">{results.length} prospek</p>
      {results.length === 0 ? <p className="empty-state">Tidak ada prospek dengan nama itu.</p> : (
        <ul className="queue">
          {results.map((lead) => (
            <li key={lead.id}>
              <Link className="queue-row" href={`/leads/${lead.id}`}>
                <span className={`avatar ${lead.color}`} aria-hidden="true">{lead.initials}</span>
                <span className="row-title"><strong>{lead.name}</strong><small>{lead.source}</small></span>
                <span className={`status ${stageTone[lead.stage]}`}>{stages[lead.stage]}</span>
                <ArrowUpRight className="row-arrow" size={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
