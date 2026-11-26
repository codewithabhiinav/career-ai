 "use client";
import {useEffect,useState} from "react";
import {createClient} from "@/lib/supabase-browser";
import Link from "next/link";

export default function Page(){
 const [rows,setRows]=useState<Record<string,unknown>[]>([]); const [error,setError]=useState("");
 useEffect(()=>{createClient().from("students").select("*").limit(50).then(({data,error})=>{if(error)setError(error.message); else setRows((data||[]) as Record<string,unknown>[])})},[]);
 const cols="full_name, college, degree, branch, cgpa".split(", ");
 return <div className="dashboard"><aside className="sidebar"><Link href="/dashboard">← Dashboard</Link></aside><main className="content"><p className="eyebrow">DATABASE MODULE</p><h1 className="section-title">Students</h1><div className="table-wrap"><table className="table"><thead><tr>{cols.map(c=><th key={c}>{c.replaceAll("_"," ")}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{cols.map(c=><td key={c}>{String(r[c]??"—")}</td>)}</tr>)}</tbody></table></div>{error&&<p className="muted">Supabase: {error}</p>}<p className="muted" style={{marginTop:20}}>Showing up to 50 records. CRUD forms and role-specific workflows can be added to this module.</p></main></div>
}