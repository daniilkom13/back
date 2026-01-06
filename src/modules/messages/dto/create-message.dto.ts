import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsUUID,
} from 'class-validator';
import { MessageType } from '../../../entities/message.entity';

export class CreateMessageDto {
  @ApiProperty({
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    description: 'ID получателя',
  })
  @IsUUID()
  @IsNotEmpty({ message: 'ID получателя обязательно' })
  receiverId: string;

  @ApiProperty({
    example: 'Здравствуйте! Интересует ваш аккаунт CS2',
    description: 'Текст сообщения',
  })
  @IsString()
  @IsNotEmpty({ message: 'Текст сообщения обязателен' })
  content: string;

  @ApiProperty({
    required: false,
    enum: MessageType,
    example: MessageType.TEXT,
    description: 'Тип сообщения',
  })
  @IsOptional()
  @IsEnum(MessageType)
  type?: MessageType;

  @ApiProperty({
    required: false,
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    description: 'ID связанного объявления (если сообщение о товаре)',
  })
  @IsOptional()
  @IsUUID()
  listingId?: string;

  @ApiProperty({
    required: false,
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    description: 'ID связанного заказа (если сообщение о заказе)',
  })
  @IsOptional()
  @IsUUID()
  orderId?: string;
}
