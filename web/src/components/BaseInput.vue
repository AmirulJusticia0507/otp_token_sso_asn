<script setup>
// T-03.1: input teks generik (label + error + required). v-model string/number.
const props = defineProps({
  label: { type: String, default: '' },
  type: { type: String, default: 'text' },
  error: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  autocomplete: { type: String, default: 'off' },
  inputmode: { type: String, default: undefined },
})
const model = defineModel({ type: [String, Number], default: '' })
const id = `in-${Math.random().toString(36).slice(2)}`
</script>

<template>
  <label class="block" :for="id">
    <span v-if="label" class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5b6270]">
      {{ label }}<span v-if="required" class="text-[#c93b3b]"> *</span>
    </span>
    <input
      :id="id" v-model="model" :type="type" :placeholder="placeholder"
      :required="required" :disabled="disabled" :autocomplete="autocomplete"
      :inputmode="inputmode"
      class="w-full rounded-md border bg-white px-3 py-2 text-[13px] text-[#1b1e24] placeholder:text-[#8b919c] outline-none transition focus:ring-3 focus:ring-[#eaf1fd] disabled:bg-[#f2f3f5] disabled:text-[#7b818c]"
      :class="error ? 'border-[#c93b3b] focus:border-[#c93b3b] focus:ring-[#fff7f7]' : 'border-[#dfe2e7] focus:border-[#2563c9]'"
    />
    <p v-if="error" class="mt-1 text-xs font-medium text-[#b42f2f]">{{ error }}</p>
  </label>
</template>
