import type { Block } from "@/lib/contentOverview";
import type { CourseOverviewVariant } from "@/lib/courseOverview/model";
import { ContentBlocks } from "./ContentBlocks";
import { printStyles as ps } from "./PrintSheet";

function duration(minutes?: number) {
  if (!minutes) return "";
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return [h ? h + " hr" : "", m ? m + " min" : ""].filter(Boolean).join(" ");
}

/** The printed Course Overview: one route of the qualification, laid out for A4. */
export function CourseOverviewPrint({ course, blocks = [] }: { course?: CourseOverviewVariant; blocks?: Block[] }) {
  const names = new Map(course?.assessments.map(a => [a.id, a.label]));
  return <>
    {course && <>
      <p className={ps.muted}>{course.summary}</p>
      {course.assessments.length > 0 && <>
        <h2>Assessment at a glance</h2>
        <table>
          <thead><tr><th>Component</th><th>Time</th><th>Marks</th><th>Weight</th><th>What’s assessed</th></tr></thead>
          <tbody>{course.assessments.map(a => <tr key={a.id}>
            <td><strong>{a.label}</strong>{a.code && <><br /><span className={ps.muted}>{a.code}</span></>}</td>
            <td>{duration(a.minutes)}</td><td>{a.marks ?? ""}</td><td>{a.weight}</td><td>{a.summary}</td>
          </tr>)}</tbody>
        </table>
      </>}
      {!!course.topics?.length && <>
        <h2>Topics and where they’re assessed</h2>
        {course.topicNote && <p className={ps.muted}>{course.topicNote}</p>}
        <table>
          <thead><tr><th>Topic</th><th>Assessed in</th></tr></thead>
          <tbody>{course.topics.map((topic, i) => <tr key={i}>
            <td>
              <strong>{topic.number ? topic.number + " · " : ""}{topic.title}</strong>
              {topic.note && <p className={ps.muted}>{topic.note}</p>}
              {!!topic.subtopics?.length && <p>{topic.subtopics.join(" · ")}</p>}
            </td>
            <td style={{ width: "26%" }}>{topic.assessedIn.map(id => names.get(id) ?? id).join(", ")}</td>
          </tr>)}</tbody>
        </table>
      </>}
      {!!course.options?.length && <>
        <h2>Topic options</h2>
        {course.options.map((group, i) => <div key={i} className={ps.keep}>
          <h3>{group.label}</h3>
          <p className={ps.muted}>{group.intro}</p>
          <ul className={ps.bullets}>{group.choices.map((choice, j) => <li key={j}>{choice.code} · {choice.title}{choice.british && " (British option)"}</li>)}</ul>
        </div>)}
      </>}
      {course.requirements.length > 0 && <>
        <h2>Coursework, practicals and other requirements</h2>
        {course.requirements.map((r, i) => <div key={i} className={ps.keep}>
          <h3>{r.label}</h3>
          <p>{r.text}</p>
          {!!r.items?.length && <ul className={ps.bullets}>{r.items.map((item, j) => <li key={j}>{item.text}{item.assessedIn && " · " + item.assessedIn}</li>)}</ul>}
        </div>)}
      </>}
      {course.sources.length > 0 && <>
        <h2>Official exam board sources</h2>
        <ul className={ps.bullets}>{course.sources.map((source, i) => <li key={i}>{source.label}: {source.href}</li>)}</ul>
      </>}
    </>}
    {blocks.length > 0 && <div><ContentBlocks blocks={blocks} /></div>}
  </>;
}
