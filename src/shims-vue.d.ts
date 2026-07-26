declare module 'vue' {
  export function ref<T>(value: T): { value: T }
  export function computed<T>(getter: () => T): { value: T }
  export const onMounted: any
  export const onUnmounted: any
  export const onBeforeMount: any
  export const onBeforeUnmount: any
  export const watch: any
  export const reactive: any
  export const readonly: any
  export const watchEffect: any
  export const defineComponent: any
  export const defineExpose: any
  export const withDefaults: any
  export const inject: any
  export const provide: any
  export const toRef: any
  export const toRefs: any
  export const isRef: any
  export const unref: any
  export const shallowRef: any
  export const triggerRef: any
  export const effectScope: any
  export const getCurrentInstance: any
  export const nextTick: any
  export const useSlots: any
  export const useAttrs: any
  export const useCssModule: any
  export const onActivated: any
  export const onDeactivated: any
  export const onCreated: any
  export const onBeforeCreate: any
  export const onBeforeUpdate: any
  export const onUpdated: any
  export const onErrorCaptured: any
  export const createApp: any
  export const createSSRApp: any
  export const h: any
  export const Transition: any
  export const TransitionGroup: any
  export const KeepAlive: any
  export const Teleport: any
  export const Suspense: any
  export const defineAsyncComponent: any
  export const useCssVars: any
  export const setTransitionHoistCmp: any
}

declare module 'pinia' {
  export const defineStore: any
  export const storeToRefs: any
  export const createPinia: any
  export const setActivePinia: any
  export const getActivePinia: any
}

declare module '@dcloudio/uni-app'
