import * as React from "react";
import { useAuth } from "@/lib/auth";

export function useCollectionData<T extends { id: string }>(repo: {
  list: () => Promise<T[]>;
  subscribe: (onData: (rows: T[]) => void) => () => void;
}) {
  const { user, isLoading: authLoading } = useAuth();
  const [rows, setRows] = React.useState<T[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;

    if (authLoading) {
      setLoading(true);
      return () => {
        active = false;
      };
    }

    if (!user) {
      setRows([]);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);

    void repo
      .list()
      .then((next) => {
        if (!active) return;
        setRows(next);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsub = repo.subscribe((next) => {
      if (!active) return;
      setRows(next);
      setLoading(false);
    });

    return () => {
      active = false;
      unsub();
    };
  }, [repo, authLoading, user?.gymId, user?.id, user?.role]);

  return { rows, setRows, loading };
}
