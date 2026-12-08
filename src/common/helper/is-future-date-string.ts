import { registerDecorator, ValidationOptions } from 'class-validator';

export function IsFutureDateString(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isFutureDateString',
      target: object.constructor,
      propertyName,
      options: {
        message: 'Date must be in the future',
        ...validationOptions,
      },
      validator: {
        validate(value: unknown): boolean {
          if (typeof value !== 'string') return false;
          // Compare against today's YYYY-MM-DD in UTC (or local timezone)
          const today: string = new Date().toISOString().split('T')[0];
          return value > today; // Use >= if today is allowed
        },
      },
    });
  };
}
