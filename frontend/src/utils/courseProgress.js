export function getResumeLessonId(lessons, completions = []) {
  if (!lessons.length) return null

  const completedIds = new Set(completions.map((completion) => String(completion.lesson_id)))
  const lastCompletedIndex = lessons.reduce(
    (lastIndex, lesson, index) => completedIds.has(String(lesson.id)) ? index : lastIndex,
    -1,
  )
  const nextUncompleted = lessons
    .slice(lastCompletedIndex + 1)
    .find((lesson) => !completedIds.has(String(lesson.id)))
  const firstUncompleted = lessons.find((lesson) => !completedIds.has(String(lesson.id)))

  return (nextUncompleted ?? firstUncompleted ?? lessons[lessons.length - 1]).id
}
