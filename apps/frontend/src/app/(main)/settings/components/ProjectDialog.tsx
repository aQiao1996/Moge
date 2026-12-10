'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ControllerRenderProps, FieldPath } from 'react-hook-form';

import { Plus } from 'lucide-react';

import {
  createProjectSchema,
  updateProjectSchema,
  type CreateProjectValues,
  type UpdateProjectValues,
  type Project,
} from '@moge/types';

import MogeFormDialog, { type FieldConfig } from '@/app/components/MogeFormDialog';
import { MogeInput } from '@/app/components/MogeInput';
import { MogeTextarea } from '@/app/components/MogeTextarea';
import { MogeFormSelect } from '@/app/components/MogeFormSelect';
import { MogeMultiSelect } from '@/app/components/MogeMultiSelect';
import { Button } from '@/components/ui/button';
import { getSettingsLibrary, type SettingItem } from '@/api/settings.api';
import { useDictStore } from '@/stores/dictStore';
import { getDictLabel } from '@/app/(main)/outline/utils/dictUtils';

interface ProjectDialogProps {
  mode: 'create' | 'edit';
  item?: Project;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSubmit?: (values: CreateProjectValues | UpdateProjectValues) => Promise<void>;
}

/**
 * 设定库数据类型定义
 * 包含角色、系统、世界和辅助设定的列表数据
 */
interface SettingsLibraryData {
  characters: SettingItem[];
  systems: SettingItem[];
  worlds: SettingItem[];
  misc: SettingItem[];
}

/**
 * 小说项目创建/编辑对话框组件
 * 提供项目的基本信息编辑功能，包括名称、类型、描述和设定库关联
 *
 * @param mode 对话框模式，'create' 创建模式或 'edit' 编辑模式
 * @param item 编辑模式下的项目数据
 * @param trigger 触发对话框的自定义元素
 * @param open 对话框是否打开（受控模式）
 * @param onOpenChange 对话框打开状态变化回调
 * @param onSubmit 表单提交回调函数
 */
export default function ProjectDialog({
  mode,
  item,
  trigger,
  open,
  onOpenChange,
  onSubmit,
}: ProjectDialogProps) {
  const isEditMode = mode === 'edit';

  const { novelTypes, fetchNovelTypes } = useDictStore();

  useEffect(() => {
    void fetchNovelTypes();
  }, [fetchNovelTypes]);

  /**
   * 项目类型选项
   * 直接取自字典 novel_types（value 为存储值，label 为展示文案），
   * 避免在前端硬编码类型列表导致与字典不同步
   */
  const projectTypeOptions = useMemo(() => {
    const options = novelTypes
      .filter((type) => type.isEnabled)
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((type) => ({ value: type.value, label: type.label }));

    // 编辑历史数据时，若项目已存的类型不在字典中，补一项以免下拉框空着、保存时丢值
    const currentType = item?.type;
    if (currentType && !options.some((option) => option.value === currentType)) {
      options.unshift({ value: currentType, label: getDictLabel(novelTypes, currentType) });
    }

    return options;
  }, [novelTypes, item?.type]);

  const [settingsLibrary, setSettingsLibrary] = useState<SettingsLibraryData>({
    characters: [],
    systems: [],
    worlds: [],
    misc: [],
  });
  const [loadingSettings, setLoadingSettings] = useState(false);

  /**
   * 将设定库数据转换为下拉选项格式
   * 生成适用于 MogeMultiSelect 组件的选项数据
   */
  const settingsOptions = useMemo(
    () => ({
      characters: settingsLibrary.characters.map((item) => ({
        value: String(item.id),
        label: item.name,
        description: item.description,
      })),
      systems: settingsLibrary.systems.map((item) => ({
        value: String(item.id),
        label: item.name,
        description: item.description,
      })),
      worlds: settingsLibrary.worlds.map((item) => ({
        value: String(item.id),
        label: item.name,
        description: item.era ? `${item.description} (${item.era})` : item.description,
      })),
      misc: settingsLibrary.misc.map((item) => ({
        value: String(item.id),
        label: item.name,
        description: item.description,
      })),
    }),
    [settingsLibrary]
  );

  /**
   * 表单字段配置
   * 定义项目对话框中所有表单字段的元数据
   */
  const fields = useMemo<FieldConfig<CreateProjectValues>[]>(
    () => [
      { name: 'name', label: '项目名称', required: true },
      { name: 'type', label: '项目类型', required: true },
      { name: 'description', label: '项目描述' },
      { name: 'characters', label: '角色设定', section: '设定库关联' },
      { name: 'systems', label: '系统设定', section: '设定库关联' },
      { name: 'worlds', label: '世界设定', section: '设定库关联' },
      { name: 'misc', label: '辅助设定', section: '设定库关联' },
    ],
    []
  );

  /**
   * 渲染表单控件
   * 根据字段名称返回对应的输入组件
   *
   * @param field 表单字段控制器属性
   * @param name 字段名称
   * @returns 对应的表单控件JSX元素
   */
  const renderControl = useCallback(
    (
      field: ControllerRenderProps<CreateProjectValues, FieldPath<CreateProjectValues>>,
      name: FieldPath<CreateProjectValues>
    ) => {
      if (name === 'type') {
        return (
          <MogeFormSelect
            value={field.value as string}
            onChange={field.onChange}
            onBlur={field.onBlur}
            placeholder="请选择项目类型"
            options={projectTypeOptions}
            disabled={field.disabled}
          />
        );
      }

      if (name === 'description') {
        return (
          <MogeTextarea
            autoComplete="off"
            placeholder="简要描述您的小说项目（可选）"
            value={(field.value as string) || ''}
            onChange={(e) => field.onChange(e.target.value)}
            onBlur={field.onBlur}
            name={field.name}
            disabled={field.disabled}
            rows={3}
          />
        );
      }

      // 设定库关联字段 - 角色设定
      if (name === 'characters') {
        return (
          <MogeMultiSelect
            options={settingsOptions.characters}
            value={(field.value as string[]) || []}
            onChange={field.onChange}
            onBlur={field.onBlur}
            placeholder="选择角色设定（可选）"
            disabled={field.disabled}
            loading={loadingSettings}
            emptyMessage="暂无角色设定，请先在设定库中创建"
            maxDisplay={3}
          />
        );
      }

      // 设定库关联字段 - 系统设定
      if (name === 'systems') {
        return (
          <MogeMultiSelect
            options={settingsOptions.systems}
            value={(field.value as string[]) || []}
            onChange={field.onChange}
            onBlur={field.onBlur}
            placeholder="选择系统设定（可选）"
            disabled={field.disabled}
            loading={loadingSettings}
            emptyMessage="暂无系统设定，请先在设定库中创建"
            maxDisplay={3}
          />
        );
      }

      // 设定库关联字段 - 世界设定
      if (name === 'worlds') {
        return (
          <MogeMultiSelect
            options={settingsOptions.worlds}
            value={(field.value as string[]) || []}
            onChange={field.onChange}
            onBlur={field.onBlur}
            placeholder="选择世界设定（可选）"
            disabled={field.disabled}
            loading={loadingSettings}
            emptyMessage="暂无世界设定，请先在设定库中创建"
            maxDisplay={3}
          />
        );
      }

      // 设定库关联字段 - 辅助设定
      if (name === 'misc') {
        return (
          <MogeMultiSelect
            options={settingsOptions.misc}
            value={(field.value as string[]) || []}
            onChange={field.onChange}
            onBlur={field.onBlur}
            placeholder="选择辅助设定（可选）"
            disabled={field.disabled}
            loading={loadingSettings}
            emptyMessage="暂无辅助设定，请先在设定库中创建"
            maxDisplay={3}
          />
        );
      }

      return (
        <MogeInput
          autoComplete="off"
          placeholder={name === 'name' ? '输入项目名称，如"仙侠传说"' : ''}
          value={(field.value as string) || ''}
          onChange={(e) => field.onChange(e.target.value)}
          onBlur={field.onBlur}
          name={field.name}
          disabled={field.disabled}
        />
      );
    },
    [settingsOptions, loadingSettings, projectTypeOptions]
  );

  /**
   * 处理表单提交
   * @param values 表单数据
   */
  const handleSubmit = useCallback(
    async (values: CreateProjectValues) => {
      if (onSubmit) {
        await onSubmit(values);
      }
    },
    [onSubmit]
  );

  /**
   * 处理对话框打开事件
   * 当对话框打开时加载设定库数据
   */
  const handleOpen = useCallback(() => {
    setLoadingSettings(true);
    getSettingsLibrary()
      .then((data) => {
        setSettingsLibrary(data);
      })
      .catch((error) => {
        console.error('Failed to load settings library:', error);
      })
      .finally(() => setLoadingSettings(false));
  }, []);

  return (
    <MogeFormDialog<CreateProjectValues>
      mode={mode}
      title={isEditMode ? '编辑小说项目' : '创建小说项目'}
      description={isEditMode ? '修改项目信息' : '创建一个新的小说项目，开始构建您的设定集'}
      createSchema={createProjectSchema}
      updateSchema={updateProjectSchema}
      fields={fields}
      renderControl={renderControl}
      onSubmit={handleSubmit}
      onOpen={handleOpen}
      item={item as CreateProjectValues}
      trigger={trigger}
      open={open}
      onOpenChange={onOpenChange}
      defaultTrigger={
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          创建小说项目
        </Button>
      }
      maxWidth="lg"
      submitText={isEditMode ? '保存' : '创建'}
    />
  );
}
