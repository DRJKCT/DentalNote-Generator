import { AnswerValue, ConditionExpr } from './types';

export function evaluateCondition(
  expr: ConditionExpr | undefined,
  scope: Record<string, AnswerValue | undefined>
): boolean {
  if (!expr) return true;

  if ('and' in expr) {
    return expr.and.every((child) => evaluateCondition(child, scope));
  }
  if ('or' in expr) {
    return expr.or.some((child) => evaluateCondition(child, scope));
  }

  const raw = scope[expr.field];

  switch (expr.op) {
    case 'equals':
      return raw === expr.value;
    case 'notEquals':
      return raw !== undefined && raw !== expr.value;
    case 'in':
      return Array.isArray(expr.value) && raw !== undefined && expr.value.includes(raw as string | number);
    case 'containsAny': {
      if (!Array.isArray(raw) || !Array.isArray(expr.value)) return false;
      return expr.value.some((target) => raw.includes(String(target)));
    }
    default:
      return false;
  }
}