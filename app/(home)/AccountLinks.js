"use client";

import Link from "next/link";
import { useAuth } from "@/providers/AuthContext";
import { IconArrow } from "./icons";

export default function AccountLinks({ header = false }) {
  const { user } = useAuth();
  return (
    <>
      {header &&
        (user ? (
          <span className="ng-name">{user.name}</span>
        ) : (
          <Link prefetch={false} href="/login" className="ng-login">
            Sign in
          </Link>
        ))}
      <Link
        prefetch={false}
        href={user ? "/dashboard" : "/register"}
        className="ng-button"
      >
        {user ? "Open dashboard" : "Get started free"}
        {!header && <IconArrow />}
      </Link>
    </>
  );
}
