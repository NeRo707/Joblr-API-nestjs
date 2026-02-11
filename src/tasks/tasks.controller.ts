import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { TasksService } from '@/tasks/tasks.service';
import { CreateTaskDto } from '@/tasks/dto/create-task.dto';
import { UpdateTaskDto } from '@/tasks/dto/update-task.dto';
import { JwtGuard } from '@/auth/jwt/jwt.guard';
import { CurrentUser } from '@/auth/decorators/current-user.decorator';

@Controller('tasks')
@UseGuards(JwtGuard) // Protect all task endpoints
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  create(
    @Body() createTaskDto: CreateTaskDto,
    @CurrentUser('id') userId: number,
  ) {
    // Get userId from JWT token automatically
    return this.tasksService.create(createTaskDto, userId);
  }

  @Get()
  findAll(@CurrentUser('id') userId: number) {
    // Get userId from JWT token
    return this.tasksService.findByUserId(userId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.tasksService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTaskDto: UpdateTaskDto,
  ) {
    return this.tasksService.update(id, updateTaskDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    this.tasksService.remove(id);
    return { message: `Task ${id} deleted successfully` };
  }
}
