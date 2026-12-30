import { Sk, SkFrame } from "@/components/Skeleton";

/**
 * The admin console, before its directory has arrived.
 *
 * Same contract as the dashboard skeletons: this draws the content column
 * only. app/admin/layout.js owns AppShell, so the console's nav, identity and
 * appearance control stay on screen for the whole wait — the previous
 * full-screen Loader took them with it.
 *
 * The shapes are the page's own — masthead, a row of figures, a card — rather
 * than a generic card stack. The admin visual language lives in
 * app/admin/admin.css, which is exactly what has not rendered yet, so this
 * frame leans on the .m-sk-* vocabulary instead: those rules carry their own
 * --sk-* tokens and read correctly outside any page scope.
 */
export default function AdminConsoleSkeleton() {
  return (
    <SkFrame label="Loading the admin console">
      <div className="m-sk-head m-sk-head-ruled">
        <div className="m-sk-head-l">
          <Sk w={62} h={10} r={3} />
          <Sk w={186} h={30} r={6} />
          <Sk w={332} h={11} r={3} />
        </div>
      </div>

      {/* Four figures, then the first band of content. */}
      <div
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        style={{ marginTop: 20 }}
      >
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="m-sk-card" style={{ padding: 18 }}>
            <Sk w={64} h={9} r={3} />
            <div style={{ height: 10 }} />
            <Sk w={52} h={22} r={5} />
            <div style={{ height: 8 }} />
            <Sk w="80%" h={9} r={3} />
          </div>
        ))}
      </div>

      <div className="m-sk-card m-sk-flush" style={{ marginTop: 20 }}>
        <div className="m-sk-card-h2">
          <Sk w={98} h={12} r={3} />
          <Sk w={130} h={9} r={3} />
        </div>
        <div className="m-sk-tbl">
          <div className="m-sk-trow m-sk-thead">
            {[86, 62, 44, 54].map((w, i) => (
              <Sk key={i} w={w} h={9} r={3} />
            ))}
          </div>
          {[0, 1, 2, 3, 4].map((i) => (
            <div className="m-sk-trow" key={i}>
              <Sk
                w={i % 3 === 0 ? "72%" : i % 3 === 1 ? "56%" : "64%"}
                h={11}
                r={3}
              />
              <Sk w="46%" h={10} r={3} />
              <Sk w={34} h={10} r={3} />
              <Sk w={46} h={10} r={3} />
            </div>
          ))}
        </div>
      </div>
    </SkFrame>
  );
}
