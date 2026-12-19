<script setup lang="ts">
import dayjs from 'dayjs'
import type { CalendarKind, EventDetail, Member, Tag } from '~/types'

const REPEAT_OPTIONS = [
  { value: 'none', label: '不重复' },
  { value: 'daily', label: '每天' },
  { value: 'weekly', label: '每周' },
  { value: 'biweekly', label: '每两周' },
  { value: 'triweekly', label: '每三周' },
  { value: 'monthly', label: '每月同日' },
  { value: 'yearly', label: '每年同日' },
]

const WEEKLY_INTERVALS: Record<string, number> = { weekly: 1, biweekly: 2, triweekly: 3 }

const route = useRoute()
const router = useRouter()
const { memberId: identityId } = useIdentity()
const api = useApi()
const rawId = computed(() => String(route.params.id ?? 'new'))
const isNew = computed(() => rawId.value === 'new')

const members = ref<Member[]>([])
const tags = ref<Tag[]>([])
const loading = ref(!isNew.value)
const saving = ref(false)
const error = ref('')
const newTagName = ref('')

const form = reactive({
  title: '',
  startDate:
    typeof route.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(route.query.date)
      ? route.query.date
      : dayjs().format('YYYY-MM-DD'),
  allDay: true,
  startTime: '09:00',
  memberIds: identityId.value ? [identityId.value] : ([] as number[]),
  tagIds: [] as number[],
  calendar: 'solar' as CalendarKind,
  lunarMonth: 1,
  lunarDay: 1,
  repeat: 'none',
  endDate: '',
  note: '',
})

onMounted(async () => {
  if (!identityId.value) {
    router.replace({ path: '/settings', query: { login: '1' } })
    loading.value = false
    return
  }

  const [memberList, tagList] = await Promise.all([
    $fetch<Member[]>('/api/members').catch(() => []),
    $fetch<Tag[]>('/api/tags').catch(() => []),
  ])
  members.value = memberList
  tags.value = tagList

  if (isNew.value) return
  try {
    const detail = await $fetch<EventDetail>(`/api/events/${rawId.value}`)
    form.title = detail.title
    form.startDate = detail.startDate
    form.allDay = detail.allDay
    form.startTime = detail.startTime ?? '09:00'
    form.memberIds = detail.members.map((member) => member.id)
    form.tagIds = detail.tags.map((tag) => tag.id)
    form.calendar = detail.calendar
    form.lunarMonth = detail.lunarMonth ?? 1
    form.lunarDay = detail.lunarDay ?? 1
    form.repeat =
      detail.freq === 'weekly'
        ? detail.interval === 3
          ? 'triweekly'
          : detail.interval === 2
            ? 'biweekly'
            : 'weekly'
        : detail.freq
    form.endDate = detail.endDate ?? ''
    form.note = detail.note ?? ''
  } catch (err: any) {
    error.value = err?.data?.statusMessage || err?.statusMessage || '事项加载失败'
  } finally {
    loading.value = false
  }
})

function isMemberSelected(id: number) {
  return form.memberIds.includes(id)
}

function toggleMember(id: number) {
  form.memberIds = isMemberSelected(id)
    ? form.memberIds.filter((item) => item !== id)
    : [...form.memberIds, id]
}

function isTagSelected(id: number) {
  return form.tagIds.includes(id)
}

function toggleTag(id: number) {
  form.tagIds = isTagSelected(id) ? form.tagIds.filter((item) => item !== id) : [...form.tagIds, id]
}

async function createTag() {
  const name = newTagName.value.trim()
  if (!name) return
  error.value = ''
  try {
    const res = await api<{ tag: Tag }>('/api/tags', { method: 'POST', body: { name } })
    if (!tags.value.some((tag) => tag.id === res.tag.id)) tags.value.push(res.tag)
    if (!form.tagIds.includes(res.tag.id)) form.tagIds.push(res.tag.id)
    newTagName.value = ''
  } catch (err: any) {
    error.value = err?.data?.statusMessage || err?.statusMessage || '标签创建失败'
  }
}

function setCalendar(value: CalendarKind) {
  form.calendar = value
  if (value === 'lunar') {
    form.repeat = 'yearly'
    form.endDate = ''
  }
}

function buildPayload() {
  const isLunar = form.calendar === 'lunar'
  const isWeekly = !isLunar && form.repeat in WEEKLY_INTERVALS
  return {
    title: form.title.trim(),
    startDate: form.startDate,
    allDay: form.allDay,
    startTime: form.allDay ? null : form.startTime,
    memberIds: form.memberIds,
    tagIds: form.tagIds,
    calendar: form.calendar,
    lunarMonth: isLunar ? form.lunarMonth : null,
    lunarDay: isLunar ? form.lunarDay : null,
    freq: isLunar ? 'yearly' : isWeekly ? 'weekly' : form.repeat,
    interval: isWeekly ? (WEEKLY_INTERVALS[form.repeat] ?? 1) : 1,
    endDate: isLunar || form.repeat === 'none' ? null : form.endDate || null,
    note: form.note.trim() || null,
  }
}

async function save() {
  error.value = ''
  if (!form.title.trim()) {
    error.value = '请填写事项标题'
    return
  }
  if (form.repeat !== 'none' && form.endDate && form.endDate < form.startDate) {
    error.value = '重复结束日期不能早于开始日期'
    return
  }

  saving.value = true
  try {
    if (isNew.value) {
      await api('/api/events', { method: 'POST', body: buildPayload() })
    } else {
      await api(`/api/events/${rawId.value}`, { method: 'PATCH', body: buildPayload() })
    }
    router.replace({ path: '/calendar', query: { d: form.startDate } })
  } catch (err: any) {
    error.value = err?.data?.statusMessage || err?.statusMessage || '保存失败'
  } finally {
    saving.value = false
  }
}

async function remove() {
  if (!window.confirm(`删除「${form.title}」？`)) return
  saving.value = true
  try {
    await api(`/api/events/${rawId.value}`, { method: 'DELETE' })
    router.replace('/list')
  } catch (err: any) {
    error.value = err?.data?.statusMessage || err?.statusMessage || '删除失败'
    saving.value = false
  }
}

function goBack() {
  if (window.history.length > 1) router.back()
  else router.replace('/')
}
</script>

<template>
  <div class="mx-auto flex min-h-screen w-full max-w-md flex-col px-4 pt-5 pb-[calc(2rem+env(safe-area-inset-bottom))]">
    <header class="flex items-center gap-3">
      <button
        type="button"
        class="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-low text-lg text-on-surface-variant shadow-sm ring-1 ring-outline-variant active:scale-95"
        aria-label="返回"
        @click="goBack"
      >
        ‹
      </button>
      <h1 class="text-lg font-semibold text-on-surface">{{ isNew ? '新建事项' : '编辑事项' }}</h1>
    </header>

    <p v-if="loading" class="mt-6 text-sm text-on-surface-variant">加载中…</p>

    <template v-else>
      <div class="mt-5 divide-y divide-outline-variant rounded-2xl bg-surface-container-low shadow-sm ring-1 ring-outline-variant">
        <label class="block p-4">
          <span class="text-[11px] text-on-surface-variant">标题</span>
          <input
            v-model="form.title"
            maxlength="60"
            placeholder="例如：报修洗衣机"
            class="mt-1 w-full bg-transparent text-base outline-none placeholder:text-outline-variant"
          />
        </label>

        <div class="p-4">
          <div class="flex items-center justify-between">
            <span class="text-sm text-on-surface-variant">历法</span>
            <div class="flex rounded-full bg-surface-container-high p-0.5">
              <button
                type="button"
                class="rounded-full px-3 py-1 text-xs font-medium transition"
                :class="form.calendar === 'solar' ? 'bg-surface-container-low text-on-surface shadow-sm' : 'text-on-surface-variant'"
                @click="setCalendar('solar')"
              >
                公历
              </button>
              <button
                type="button"
                class="rounded-full px-3 py-1 text-xs font-medium transition"
                :class="form.calendar === 'lunar' ? 'bg-surface-container-low text-on-surface shadow-sm' : 'text-on-surface-variant'"
                @click="setCalendar('lunar')"
              >
                农历
              </button>
            </div>
          </div>
          <template v-if="form.calendar === 'lunar'">
            <div class="mt-3 grid grid-cols-2 gap-2">
              <label class="rounded-xl bg-surface-container px-3 py-2">
                <span class="text-[11px] text-on-surface-variant">农历月</span>
                <select v-model.number="form.lunarMonth" class="mt-0.5 w-full bg-transparent text-base outline-none">
                  <option v-for="(name, index) in LUNAR_MONTHS" :key="name" :value="index + 1">
                    {{ name }}
                  </option>
                </select>
              </label>
              <label class="rounded-xl bg-surface-container px-3 py-2">
                <span class="text-[11px] text-on-surface-variant">农历日</span>
                <select v-model.number="form.lunarDay" class="mt-0.5 w-full bg-transparent text-base outline-none">
                  <option v-for="(name, index) in LUNAR_DAYS" :key="name" :value="index + 1">
                    {{ name }}
                  </option>
                </select>
              </label>
            </div>
            <p class="mt-2 text-[11px] text-on-surface-variant">
              {{ lunarText(form.lunarMonth, form.lunarDay) }} · 每年自动换算成对应公历日期
            </p>
          </template>
        </div>

        <label v-if="form.calendar === 'solar'" class="flex items-center justify-between p-4">
          <span class="text-sm text-on-surface-variant">日期</span>
          <input v-model="form.startDate" type="date" class="bg-transparent text-right text-base outline-none" />
        </label>

        <div class="flex items-center justify-between p-4">
          <span class="text-sm text-on-surface-variant">全天</span>
          <button
            type="button"
            role="switch"
            :aria-checked="form.allDay"
            class="relative h-6 w-11 rounded-full transition-colors"
            :class="form.allDay ? 'bg-primary' : 'bg-surface-container-highest'"
            @click="form.allDay = !form.allDay"
          >
            <span
              class="absolute top-0.5 h-5 w-5 rounded-full bg-surface-container-low shadow transition-all"
              :class="form.allDay ? 'left-[22px]' : 'left-0.5'"
            ></span>
          </button>
        </div>

        <label v-if="!form.allDay" class="flex items-center justify-between p-4">
          <span class="text-sm text-on-surface-variant">时间</span>
          <input v-model="form.startTime" type="time" class="bg-transparent text-right text-base outline-none" />
        </label>

        <div class="p-4">
          <div class="flex items-center justify-between">
            <span class="text-sm text-on-surface-variant">成员</span>
            <span class="text-[11px] text-on-surface-variant">可多选，不选即全家共用</span>
          </div>
          <div class="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              class="rounded-full px-3 py-1.5 text-xs font-medium transition"
              :class="form.memberIds.length ? 'bg-surface-container-high text-on-surface-variant' : 'bg-primary text-on-primary'"
              @click="form.memberIds = []"
            >
              全家
            </button>
            <button
              v-for="member in members"
              :key="member.id"
              type="button"
              class="rounded-full px-3 py-1.5 text-xs font-medium transition"
              :class="isMemberSelected(member.id) ? 'text-white' : 'bg-surface-container-high text-on-surface-variant'"
              :style="isMemberSelected(member.id) ? { backgroundColor: member.color } : {}"
              @click="toggleMember(member.id)"
            >
              {{ member.name }}
            </button>
          </div>
        </div>

        <div class="p-4">
          <div class="flex items-center justify-between">
            <span class="text-sm text-on-surface-variant">标签</span>
            <span class="text-[11px] text-on-surface-variant">可多选，可新建</span>
          </div>
          <div v-if="tags.length" class="mt-2 flex flex-wrap gap-2">
            <button
              v-for="tag in tags"
              :key="tag.id"
              type="button"
              class="rounded-full px-3 py-1.5 text-xs font-medium transition"
              :class="isTagSelected(tag.id) ? 'text-white' : 'bg-surface-container-high text-on-surface-variant'"
              :style="isTagSelected(tag.id) ? { backgroundColor: tag.color } : {}"
              @click="toggleTag(tag.id)"
            >
              {{ tag.name }}
            </button>
          </div>
          <div class="mt-2 flex gap-2">
            <input
              v-model="newTagName"
              maxlength="12"
              placeholder="新建标签，如：家务"
              class="min-w-0 flex-1 rounded-xl bg-surface-container px-3 py-2 text-sm outline-none placeholder:text-outline-variant"
              @keyup.enter="createTag"
            />
            <button
              type="button"
              class="shrink-0 rounded-xl bg-surface-container-high px-3 py-2 text-xs font-medium text-on-surface-variant active:bg-surface-container-highest"
              @click="createTag"
            >
              添加
            </button>
          </div>
        </div>

        <label v-if="form.calendar === 'solar'" class="flex items-center justify-between p-4">
          <span class="text-sm text-on-surface-variant">重复</span>
          <select v-model="form.repeat" class="bg-transparent text-right text-base outline-none">
            <option v-for="option in REPEAT_OPTIONS" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </label>
        <div v-else class="flex items-center justify-between p-4">
          <span class="text-sm text-on-surface-variant">重复</span>
          <span class="text-sm text-on-surface-variant">每年（农历）</span>
        </div>

        <label
          v-if="form.calendar === 'solar' && form.repeat !== 'none'"
          class="flex items-center justify-between p-4"
        >
          <span class="text-sm text-on-surface-variant">重复结束</span>
          <input
            v-model="form.endDate"
            type="date"
            class="bg-transparent text-right text-base outline-none"
          />
        </label>
      </div>

      <label class="mt-3 block rounded-2xl bg-surface-container-low p-4 shadow-sm ring-1 ring-outline-variant">
        <span class="text-[11px] text-on-surface-variant">备注</span>
        <textarea
          v-model="form.note"
          rows="3"
          maxlength="500"
          placeholder="补充说明（可选）"
          class="mt-1 w-full resize-none bg-transparent text-base outline-none placeholder:text-outline-variant"
        ></textarea>
      </label>

      <p v-if="error" class="mt-3 rounded-xl bg-error-container px-3 py-2 text-sm text-on-error-container">{{ error }}</p>

      <button
        type="button"
        :disabled="saving"
        class="mt-5 w-full rounded-2xl bg-primary py-3.5 text-base font-medium text-on-primary shadow-lg shadow-md transition active:scale-[0.99] disabled:opacity-60"
        @click="save"
      >
        {{ saving ? '保存中…' : '保存' }}
      </button>

      <button
        v-if="!isNew"
        type="button"
        :disabled="saving"
        class="mt-3 w-full rounded-2xl py-3 text-sm font-medium text-error active:bg-error-container disabled:opacity-60"
        @click="remove"
      >
        删除事项
      </button>
    </template>
  </div>
</template>
