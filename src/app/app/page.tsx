"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Editor from "@/components/Editor";

export default function AppPage() {
  const router = useRouter();
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (localStorage.getItem("nodemind-auth")) setOk(true);
    else router.replace("/login");
  }, [router]);
  if (!ok) return <div className="login-wrap"><p className="mono">warming up the bench…</p></div>;
  return <Editor />;
}
