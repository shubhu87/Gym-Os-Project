import * as React from "react";

export function useCollectionData<T extends { id: string }>(repo: {
  list: () => Promise<T[]>;
  subscribe: (onData: (rows: T[]) => void) => () => void;
}) {
  const [rows, setRows] = React.useState<T[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;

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
  }, [repo]);

  return { rows, setRows, loading };
}
