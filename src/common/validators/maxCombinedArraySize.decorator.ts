import {
    registerDecorator,
    ValidationArguments,
    ValidationOptions,
  } from 'class-validator';
  
  export function MaxCombinedArraySize(
    max: number,
    validationOptions?: ValidationOptions,
  ) {
    return function (object: any, propertyName: string) {
      registerDecorator({
        name: 'MaxCombinedArraySize',
        target: object.constructor,
        propertyName,
        options: validationOptions,
        validator: {
          validate(_: any, args: ValidationArguments) {
            const obj: any = args.object;
  
            const a = Array.isArray(obj.language_id) ? obj.language_id.length : 0;
            const b = Array.isArray(obj.sub_language_id) ? obj.sub_language_id.length : 0;
  
            return a + b <= max;
          },
          defaultMessage() {
            return `Languages cannot exceed ${max}`;
          },
        },
      });
    };
  }
  