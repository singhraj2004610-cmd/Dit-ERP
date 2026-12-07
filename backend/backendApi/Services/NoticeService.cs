using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.DTOs;
using backendApi.Models;

namespace backendApi.Services;

public class NoticeService : INoticeService
{
    private readonly CollegeERPDbContext _context;

    public NoticeService(CollegeERPDbContext context)
    {
        _context = context;
    }

    // Get all notices for Admin, or only the teacher's own notices.
    public async Task<List<NoticeResponseDto>> GetAllAsync(
        NoticeActor actor)
    {
        if (actor.Role == NoticeActorRole.Admin)
        {
            if (actor.TeacherId.HasValue || actor.StudentId.HasValue)
            {
                throw new InvalidOperationException(
                    "Admin actor cannot have TeacherId or StudentId.");
            }
        }
        else if (actor.Role == NoticeActorRole.Teacher)
        {
            if (!actor.TeacherId.HasValue ||
                actor.TeacherId.Value <= 0 ||
                actor.StudentId.HasValue)
            {
                throw new InvalidOperationException(
                    "A valid TeacherId is required.");
            }
        }
        else if (actor.Role == NoticeActorRole.Student)
        {
            if (!actor.StudentId.HasValue ||
                actor.StudentId.Value <= 0 ||
                actor.TeacherId.HasValue)
            {
                throw new InvalidOperationException(
                    "A valid StudentId is required.");
            }
        }
        else
        {
            throw new InvalidOperationException(
                "Unsupported notice actor role.");
        }

        var query = _context.Notices
            .AsNoTracking()
            .Include(n => n.Recipients)
            .Include(n => n.Attachments)
            .AsQueryable();

        if (actor.Role == NoticeActorRole.Admin)
        {
            query = query.Include(n => n.ReadStatuses);
        }
       
else if (actor.Role == NoticeActorRole.Teacher)
{
    int teacherId = actor.TeacherId!.Value;
    DateTime now = DateTime.UtcNow;

    // Get the teacher's active department.
    var teacher = await _context.Teachers
        .AsNoTracking()
        .Where(t => t.Id == teacherId && t.IsActive)
        .Select(t => new
        {
            t.Id,
            t.DepartmentId
        })
        .FirstOrDefaultAsync();

    if (teacher == null)
    {
        throw new InvalidOperationException(
            "Teacher does not exist or is inactive.");
    }

    query = query
        .Include(n => n.ReadStatuses)
        .Where(n =>
            // Preserve access to notices created by this teacher.
            n.CreatedByTeacherId == teacherId ||

            // Retrieve published notices addressed to this teacher.
            (
                n.Status == "Published" &&
                (n.TargetAudience == "Teachers" ||
                 n.TargetAudience == "Both") &&

                (!n.ScheduledAt.HasValue ||
                 n.ScheduledAt.Value <= now) &&

                (!n.ExpiresAt.HasValue ||
                 n.ExpiresAt.Value > now) &&

                n.Recipients.Any(r =>
                    // All teachers.
                    (r.RecipientType == "Teachers" &&
                     r.RecipientReferenceId == null) ||

                    // Teachers belonging to this department.
                    (r.RecipientType == "TeacherDepartment" &&
                     r.RecipientReferenceId == teacher.DepartmentId)
                )
            )
        );
}

        else
        {
            int studentId = actor.StudentId!.Value;
            DateTime now = DateTime.UtcNow;

            // Confirm that the student exists and belongs to an active section.
            var student = await _context.Students
                .AsNoTracking()
                .Where(s =>
                    s.Id == studentId &&
                    s.Section.IsActive)
                .Select(s => new
                {
                    s.Id,
                    s.SectionId,
                    DepartmentId = s.Section.DepartmentId
                })
                .FirstOrDefaultAsync();

            if (student == null)
            {
                throw new InvalidOperationException(
                    "Student does not exist or does not belong to an active section.");
            }

            query = query
                .Include(n => n.ReadStatuses
                    .Where(r => r.StudentId == studentId))
                .Where(n =>
                    n.Status == "Published" &&
                    (n.TargetAudience == "Students" ||
                     n.TargetAudience == "Both") &&
                    (!n.ScheduledAt.HasValue ||
                     n.ScheduledAt.Value <= now) &&
                    (!n.ExpiresAt.HasValue ||
                     n.ExpiresAt.Value > now) &&
                    n.Recipients.Any(r =>
                        (r.RecipientType == "Students" &&
                         r.RecipientReferenceId == null) ||

                        (r.RecipientType == "StudentDepartment" &&
                         r.RecipientReferenceId == student.DepartmentId) ||

                        (r.RecipientType == "StudentSection" &&
                         r.RecipientReferenceId == student.SectionId)
                    ));
        }

        var notices = await query
            .OrderByDescending(n => n.CreatedAt)
            .ToListAsync();

        return notices
            .Select(MapNoticeResponse)
            .ToList();
    }


    // Get one notice by ID, respecting actor permissions.
    public async Task<NoticeResponseDto?> GetByIdAsync(
        int noticeId,
        NoticeActor actor)
    {
        if (actor.Role == NoticeActorRole.Admin)
        {
            if (actor.TeacherId.HasValue || actor.StudentId.HasValue)
            {
                throw new InvalidOperationException(
                    "Admin actor cannot have TeacherId or StudentId.");
            }
        }
        else if (actor.Role == NoticeActorRole.Teacher)
        {
            if (!actor.TeacherId.HasValue ||
                actor.TeacherId.Value <= 0 ||
                actor.StudentId.HasValue)
            {
                throw new InvalidOperationException(
                    "A valid TeacherId is required.");
            }
        }
        else if (actor.Role == NoticeActorRole.Student)
        {
            if (!actor.StudentId.HasValue ||
                actor.StudentId.Value <= 0 ||
                actor.TeacherId.HasValue)
            {
                throw new InvalidOperationException(
                    "A valid StudentId is required.");
            }
        }
        else
        {
            throw new InvalidOperationException(
                "Unsupported notice actor role.");
        }

        var query = _context.Notices
            .AsNoTracking()
            .Include(n => n.Recipients)
            .Include(n => n.Attachments)
            .AsQueryable();

        if (actor.Role == NoticeActorRole.Admin)
        {
            query = query.Include(n => n.ReadStatuses);
        }
      
else if (actor.Role == NoticeActorRole.Teacher)
{
    int teacherId = actor.TeacherId!.Value;
    DateTime now = DateTime.UtcNow;

    // Get the teacher's active department.
    var teacher = await _context.Teachers
        .AsNoTracking()
        .Where(t => t.Id == teacherId && t.IsActive)
        .Select(t => new
        {
            t.Id,
            t.DepartmentId
        })
        .FirstOrDefaultAsync();

    if (teacher == null)
    {
        throw new InvalidOperationException(
            "Teacher does not exist or is inactive.");
    }

    query = query
        .Include(n => n.ReadStatuses)
        .Where(n =>
            // Preserve access to notices created by this teacher.
            n.CreatedByTeacherId == teacherId ||

            // Retrieve published notices addressed to this teacher.
            (
                n.Status == "Published" &&
                (n.TargetAudience == "Teachers" ||
                 n.TargetAudience == "Both") &&

                (!n.ScheduledAt.HasValue ||
                 n.ScheduledAt.Value <= now) &&

                (!n.ExpiresAt.HasValue ||
                 n.ExpiresAt.Value > now) &&

                n.Recipients.Any(r =>
                    // All teachers.
                    (r.RecipientType == "Teachers" &&
                     r.RecipientReferenceId == null) ||

                    // Teachers belonging to this department.
                    (r.RecipientType == "TeacherDepartment" &&
                     r.RecipientReferenceId == teacher.DepartmentId)
                )
            )
        );
}

        else
        {
            int studentId = actor.StudentId!.Value;
            DateTime now = DateTime.UtcNow;

            var student = await _context.Students
                .AsNoTracking()
                .Where(s =>
                    s.Id == studentId &&
                    s.Section.IsActive)
                .Select(s => new
                {
                    s.Id,
                    s.SectionId,
                    DepartmentId = s.Section.DepartmentId
                })
                .FirstOrDefaultAsync();

            if (student == null)
            {
                throw new InvalidOperationException(
                    "Student does not exist or does not belong to an active section.");
            }

            query = query
                .Include(n => n.ReadStatuses
                    .Where(r => r.StudentId == studentId))
                .Where(n =>
                    n.Status == "Published" &&
                    (n.TargetAudience == "Students" ||
                     n.TargetAudience == "Both") &&
                    (!n.ScheduledAt.HasValue ||
                     n.ScheduledAt.Value <= now) &&
                    (!n.ExpiresAt.HasValue ||
                     n.ExpiresAt.Value > now) &&
                    n.Recipients.Any(r =>
                        (r.RecipientType == "Students" &&
                         r.RecipientReferenceId == null) ||

                        (r.RecipientType == "StudentDepartment" &&
                         r.RecipientReferenceId == student.DepartmentId) ||

                        (r.RecipientType == "StudentSection" &&
                         r.RecipientReferenceId == student.SectionId)
                    ));
        }

        var notice = await query
            .FirstOrDefaultAsync(n => n.Id == noticeId);

        if (notice == null)
        {
            return null;
        }

        return MapNoticeResponse(notice);
    }

    private async Task ValidateRecipientsAsync(
        string targetAudience,
        List<NoticeRecipientDto> recipients,
        NoticeActor actor)
    {
        // Validate audience.
        if (targetAudience is not ("Teachers" or "Students" or "Both"))
        {
            throw new InvalidOperationException(
                "Invalid target audience."
            );
        }

        if (recipients == null || recipients.Count == 0)
        {
            throw new InvalidOperationException(
                "At least one recipient target is required."
            );
        }

        // Prevent duplicate recipient targets.
        var duplicateTargets = recipients
            .GroupBy(r => new
            {
                r.RecipientType,
                r.RecipientReferenceId
            })
            .Any(g => g.Count() > 1);

        if (duplicateTargets)
        {
            throw new InvalidOperationException(
                "Duplicate recipient targets are not allowed."
            );
        }

        // Validate that recipient types match the selected audience.
        foreach (var recipient in recipients)
        {
            bool validType = targetAudience switch
            {
                "Teachers" =>
                    recipient.RecipientType is
                        "Teachers" or "TeacherDepartment",

                "Students" =>
                    recipient.RecipientType is
                        "Students" or "StudentDepartment" or "StudentSection",

                "Both" =>
                    recipient.RecipientType is
                        "Teachers" or "TeacherDepartment" or
                        "Students" or "StudentDepartment" or
                        "StudentSection",

                _ => false
            };

            if (!validType)
            {
                throw new InvalidOperationException(
                    $"Recipient type '{recipient.RecipientType}' does not match the target audience."
                );
            }
        }

        // Teacher-specific validation.
        if (actor.Role == NoticeActorRole.Teacher)
        {
            if (actor.TeacherId == null)
            {
                throw new InvalidOperationException(
                    "Teacher identity is missing."
                );
            }

            var teacher = await _context.Teachers
                .FirstOrDefaultAsync(t =>
                    t.Id == actor.TeacherId.Value &&
                    t.IsActive);

            if (teacher == null)
            {
                throw new InvalidOperationException(
                    "Teacher does not exist or is inactive."
                );
            }

            // Teachers can target only StudentSection recipients.
            if (recipients.Any(r =>
                r.RecipientType != "StudentSection"))
            {
                throw new InvalidOperationException(
                    "Teachers can send notices only to their assigned student sections."
                );
            }

            foreach (var recipient in recipients)
            {
                if (recipient.RecipientReferenceId == null ||
                    recipient.RecipientReferenceId <= 0)
                {
                    throw new InvalidOperationException(
                        "A valid section ID is required."
                    );
                }

                int sectionId = recipient.RecipientReferenceId.Value;

                bool sectionIsAssigned = await _context.ClassAssignments
                    .AnyAsync(ca =>
                        ca.TeacherId == teacher.Id &&
                        ca.SectionId == sectionId);

                bool sectionIsActive = await _context.Sections
                    .AnyAsync(s =>
                        s.Id == sectionId &&
                        s.IsActive);

                if (!sectionIsAssigned || !sectionIsActive)
                {
                    throw new InvalidOperationException(
                        $"Section {sectionId} is not active or is not assigned to this teacher."
                    );
                }
            }

            return;
        }

        // Only Admin or Teacher actors are supported.
        if (actor.Role != NoticeActorRole.Admin)
        {
            throw new InvalidOperationException(
                "Unsupported notice sender role."
            );
        }

        // Admin recipient validation.
        foreach (var recipient in recipients)
        {
            switch (recipient.RecipientType)
            {
                case "Teachers":
                case "Students":
                    if (recipient.RecipientReferenceId != null)
                    {
                        throw new InvalidOperationException(
                            $"Recipient type '{recipient.RecipientType}' must not have a reference ID."
                        );
                    }
                    break;

                case "TeacherDepartment":
                case "StudentDepartment":
                    {
                        if (recipient.RecipientReferenceId == null ||
                            recipient.RecipientReferenceId <= 0)
                        {
                            throw new InvalidOperationException(
                                "A valid department ID is required."
                            );
                        }

                        int departmentId =
                            recipient.RecipientReferenceId.Value;

                        bool departmentExists = await _context.Departments
                            .AnyAsync(d =>
                                d.DepartmentId == departmentId &&
                                d.IsActive);

                        if (!departmentExists)
                        {
                            throw new InvalidOperationException(
                                $"Department {departmentId} does not exist or is inactive."
                            );
                        }

                        break;
                    }

                case "StudentSection":
                    {
                        if (recipient.RecipientReferenceId == null ||
                            recipient.RecipientReferenceId <= 0)
                        {
                            throw new InvalidOperationException(
                                "A valid section ID is required."
                            );
                        }

                        int sectionId =
                            recipient.RecipientReferenceId.Value;

                        bool sectionExists = await _context.Sections
                            .AnyAsync(s =>
                                s.Id == sectionId &&
                                s.IsActive);

                        if (!sectionExists)
                        {
                            throw new InvalidOperationException(
                                $"Section {sectionId} does not exist or is inactive."
                            );
                        }

                        break;
                    }

                default:
                    throw new InvalidOperationException(
                        $"Unsupported recipient type '{recipient.RecipientType}'."
                    );
            }
        }
    }

    private async Task<List<NoticeReadStatus>> BuildReadStatusesAsync(
    Notice notice)
    {
        var teacherIds = new HashSet<int>();
        var studentIds = new HashSet<int>();

        foreach (var recipient in notice.Recipients)
        {
            int? referenceId = recipient.RecipientReferenceId;

            switch (recipient.RecipientType)
            {
                case "Teachers":
                    var allTeacherIds = await _context.Teachers
                        .Where(t => t.IsActive)
                        .Select(t => t.Id)
                        .ToListAsync();

                    teacherIds.UnionWith(allTeacherIds);
                    break;

                case "TeacherDepartment":
                    var departmentTeacherIds = await _context.Teachers
                        .Where(t =>
                            t.IsActive &&
                            t.DepartmentId == referenceId)
                        .Select(t => t.Id)
                        .ToListAsync();

                    teacherIds.UnionWith(departmentTeacherIds);
                    break;

                case "Students":
                    var allStudentIds = await _context.Students
                        .Where(s => s.Section.IsActive)
                        .Select(s => s.Id)
                        .ToListAsync();

                    studentIds.UnionWith(allStudentIds);
                    break;

                case "StudentDepartment":
                    var departmentStudentIds = await _context.Students
                        .Where(s =>
                            s.Section.IsActive &&
                            s.Section.DepartmentId == referenceId)
                        .Select(s => s.Id)
                        .ToListAsync();

                    studentIds.UnionWith(departmentStudentIds);
                    break;

                case "StudentSection":
                    var sectionStudentIds = await _context.Students
                        .Where(s =>
                            s.SectionId == referenceId &&
                            s.Section.IsActive)
                        .Select(s => s.Id)
                        .ToListAsync();

                    studentIds.UnionWith(sectionStudentIds);
                    break;

                default:
                    throw new InvalidOperationException(
                        $"Unsupported recipient type: {recipient.RecipientType}");
            }
        }

        // A published notice must have at least one actual recipient.
        if (teacherIds.Count == 0 && studentIds.Count == 0)
        {
            throw new InvalidOperationException(
                "The selected recipient targets contain no active recipients.");
        }

        var readStatuses = new List<NoticeReadStatus>();

        foreach (int teacherId in teacherIds)
        {
            readStatuses.Add(new NoticeReadStatus
            {
                Notice = notice,
                TeacherId = teacherId,
                IsRead = false
            });
        }

        foreach (int studentId in studentIds)
        {
            readStatuses.Add(new NoticeReadStatus
            {
                Notice = notice,
                StudentId = studentId,
                IsRead = false
            });
        }

        return readStatuses;
    }

    public async Task<NoticeResponseDto> CreateAsync(
    NoticeCreateDto dto,
    NoticeActor actor)
    {
        // Validate input.
        if (string.IsNullOrWhiteSpace(dto.Title))
            throw new InvalidOperationException("Notice title is required.");

        if (string.IsNullOrWhiteSpace(dto.Message))
            throw new InvalidOperationException("Notice message is required.");

        // Attachment storage is not implemented yet.
        if (dto.Attachments != null && dto.Attachments.Count > 0)
        {
            throw new InvalidOperationException(
                "Attachment uploads are not available yet.");
        }

        // Validate sender identity.
        if (actor.Role == NoticeActorRole.Admin)
        {
            if (actor.TeacherId != null)
                throw new InvalidOperationException(
                    "Admin cannot have a TeacherId.");
        }
        else if (actor.Role == NoticeActorRole.Teacher)
        {
            if (actor.TeacherId == null || actor.TeacherId <= 0)
                throw new InvalidOperationException(
                    "A valid TeacherId is required.");
        }
        else
        {
            throw new InvalidOperationException(
                "Unsupported notice sender role.");
        }

        // Validate status.
        if (dto.Status is not ("Draft" or "Published"))
        {
            throw new InvalidOperationException(
                "A new notice can only have Draft or Published status.");
        }

        DateTime now = DateTime.UtcNow;

        // Scheduled notices must remain Draft until their scheduled time.
        if (dto.ScheduledAt.HasValue)
        {
            if (dto.ScheduledAt.Value <= now)
                throw new InvalidOperationException(
                    "ScheduledAt must be a future date and time.");

            if (dto.Status != "Draft")
                throw new InvalidOperationException(
                    "A scheduled notice must have Draft status.");
        }

        // Validate expiry.
        if (dto.ExpiresAt.HasValue)
        {
            if (dto.ExpiresAt.Value <= now)
                throw new InvalidOperationException(
                    "ExpiresAt must be a future date and time.");

            if (dto.ScheduledAt.HasValue &&
                dto.ExpiresAt.Value <= dto.ScheduledAt.Value)
            {
                throw new InvalidOperationException(
                    "ExpiresAt must be later than ScheduledAt.");
            }
        }


        // Validate recipient targets.
        await ValidateRecipientsAsync(
            dto.TargetAudience,
            dto.Recipients,
            actor);

        // Create notice entity.
        var notice = new Notice
        {
            Title = dto.Title.Trim(),
            Message = dto.Message.Trim(),
            CreatedByTeacherId = actor.TeacherId,
            SenderRole = actor.Role.ToString(),
            TargetAudience = dto.TargetAudience,
            Status = dto.Status,
            CreatedAt = now,
            PublishedAt = dto.Status == "Published" ? now : null,
            ScheduledAt = dto.ScheduledAt,
            ExpiresAt = dto.ExpiresAt
        };

        // Add recipient targets.
        foreach (var recipient in dto.Recipients)
        {
            notice.Recipients.Add(new NoticeRecipient
            {
                RecipientType = recipient.RecipientType,
                RecipientReferenceId = recipient.RecipientReferenceId
            });
        }

        // Generate individual read-status records only for published notices.
        if (notice.Status == "Published")
        {
            var readStatuses = await BuildReadStatusesAsync(notice);

            foreach (var readStatus in readStatuses)
            {
                notice.ReadStatuses.Add(readStatus);
            }
        }

        // Save notice and recipients in one transaction.
        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        _context.Notices.Add(notice);

        await _context.SaveChangesAsync();

        await transaction.CommitAsync();

        // Return response.
        return new NoticeResponseDto
        {
            Id = notice.Id,
            Title = notice.Title,
            Message = notice.Message,
            CreatedByTeacherId = notice.CreatedByTeacherId,
            SenderRole = notice.SenderRole,
            TargetAudience = notice.TargetAudience,
            Status = notice.Status,
            CreatedAt = notice.CreatedAt,
            PublishedAt = notice.PublishedAt,
            ScheduledAt = notice.ScheduledAt,
            ExpiresAt = notice.ExpiresAt,

            Recipients = notice.Recipients.Select(r =>
                new NoticeRecipientDto
                {
                    RecipientType = r.RecipientType,
                    RecipientReferenceId = r.RecipientReferenceId
                }).ToList()
        };
    }

    private static NoticeResponseDto MapNoticeResponse(Notice notice)
    {
        return new NoticeResponseDto
        {
            Id = notice.Id,
            Title = notice.Title,
            Message = notice.Message,
            CreatedByTeacherId = notice.CreatedByTeacherId,
            SenderRole = notice.SenderRole,
            TargetAudience = notice.TargetAudience,
            Status = notice.Status,
            CreatedAt = notice.CreatedAt,
            PublishedAt = notice.PublishedAt,
            ScheduledAt = notice.ScheduledAt,
            ExpiresAt = notice.ExpiresAt,

            Recipients = notice.Recipients.Select(r =>
                new NoticeRecipientDto
                {
                    RecipientType = r.RecipientType,
                    RecipientReferenceId = r.RecipientReferenceId
                }).ToList(),

            Attachments = notice.Attachments.Select(a =>
                new NoticeAttachmentResponseDto
                {
                    Id = a.Id,
                    FileName = a.FileName,
                    ContentType = a.ContentType,
                    FileSize = a.FileSize,
                    UploadedAt = a.UploadedAt
                }).ToList(),

            ReadStatuses = notice.ReadStatuses.Select(r =>
                new NoticeReadStatusResponseDto
                {
                    Id = r.Id,
                    TeacherId = r.TeacherId,
                    StudentId = r.StudentId,
                    IsRead = r.IsRead,
                    ReadAt = r.ReadAt
                }).ToList()
        };
    }

    public async Task<NoticeResponseDto?> UpdateAsync(
    int noticeId,
    NoticeUpdateDto dto,
    NoticeActor actor)
    {
        // Validate sender.
        if (actor.Role == NoticeActorRole.Admin)
        {
            if (actor.TeacherId != null)
                throw new InvalidOperationException(
                    "Admin cannot have a TeacherId.");
        }
        else if (actor.Role != NoticeActorRole.Teacher ||
                 actor.TeacherId == null ||
                 actor.TeacherId <= 0)
        {
            throw new InvalidOperationException(
                "Invalid notice sender identity.");
        }

        // Load notice and related records.
        var notice = await _context.Notices
            .Include(n => n.Recipients)
            .Include(n => n.ReadStatuses)
            .Include(n => n.Attachments)
            .FirstOrDefaultAsync(n => n.Id == noticeId);

        if (notice == null)
            return null;

        // Only Admin or the original Teacher can edit.
        if (actor.Role == NoticeActorRole.Teacher &&
            notice.CreatedByTeacherId != actor.TeacherId)
        {
            throw new InvalidOperationException(
                "Teachers can only edit their own notices.");
        }

        // Cancelled notices cannot be edited.
        if (notice.Status == "Cancelled")
        {
            throw new InvalidOperationException(
                "Cancelled notices cannot be edited.");
        }

        // Attachment operations will be implemented separately.
        if (dto.Attachments.Count > 0 ||
            dto.RemoveAttachmentIds.Count > 0)
        {
            throw new InvalidOperationException(
                "Attachment updates are not available yet.");
        }

        if (string.IsNullOrWhiteSpace(dto.Title) ||
            string.IsNullOrWhiteSpace(dto.Message))
        {
            throw new InvalidOperationException(
                "Notice title and message are required.");
        }

        if (dto.Status is not ("Draft" or "Published" or "Cancelled"))
        {
            throw new InvalidOperationException(
                "Invalid notice status.");
        }

        // A published notice cannot return to Draft.
        if (notice.Status == "Published" && dto.Status == "Draft")
        {
            throw new InvalidOperationException(
                "Published notices cannot be changed back to Draft.");
        }

        // Validate recipient targets.
        await ValidateRecipientsAsync(
            dto.TargetAudience,
            dto.Recipients,
            actor);

        // Compare recipient targets.
        var existingTargets = notice.Recipients
            .Select(r => (r.RecipientType, r.RecipientReferenceId))
            .ToHashSet();

        var requestedTargets = dto.Recipients
            .Select(r => (r.RecipientType, r.RecipientReferenceId))
            .ToHashSet();

        // Cancellation preserves the original recipients and read history.
        if (dto.Status == "Cancelled")
        {
            if (notice.TargetAudience != dto.TargetAudience ||
                !existingTargets.SetEquals(requestedTargets))
            {
                throw new InvalidOperationException(
                    "Recipient targets cannot be changed when cancelling a notice.");
            }

            notice.Status = "Cancelled";
            notice.Title = dto.Title.Trim();
            notice.Message = dto.Message.Trim();

            await _context.SaveChangesAsync();

            return MapNoticeResponse(notice);
        }

        DateTime now = DateTime.UtcNow;

        // Validate scheduling.
        if (dto.ScheduledAt.HasValue)
        {
            if (dto.ScheduledAt.Value <= now)
            {
                throw new InvalidOperationException(
                    "ScheduledAt must be a future date and time.");
            }

            if (dto.Status != "Draft")
            {
                throw new InvalidOperationException(
                    "A scheduled notice must have Draft status.");
            }
        }

        // Validate expiry.
        if (dto.ExpiresAt.HasValue)
        {
            if (dto.ExpiresAt.Value <= now)
            {
                throw new InvalidOperationException(
                    "ExpiresAt must be a future date and time.");
            }

            if (dto.ScheduledAt.HasValue &&
                dto.ExpiresAt.Value <= dto.ScheduledAt.Value)
            {
                throw new InvalidOperationException(
                    "ExpiresAt must be later than ScheduledAt.");
            }
        }

        // Begin database transaction.
        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        // Remove recipient targets no longer selected.
        var removedTargets = notice.Recipients
            .Where(r => !requestedTargets.Contains(
                (r.RecipientType, r.RecipientReferenceId)))
            .ToList();

        foreach (var removedTarget in removedTargets)
        {
            notice.Recipients.Remove(removedTarget);
            _context.NoticeRecipients.Remove(removedTarget);
        }

        // Add newly selected targets.
        foreach (var recipient in dto.Recipients)
        {
            bool alreadyExists = existingTargets.Contains(
                (recipient.RecipientType, recipient.RecipientReferenceId));

            if (!alreadyExists)
            {
                notice.Recipients.Add(new NoticeRecipient
                {
                    NoticeId = notice.Id,
                    RecipientType = recipient.RecipientType,
                    RecipientReferenceId = recipient.RecipientReferenceId
                });
            }
        }

        notice.Title = dto.Title.Trim();
        notice.Message = dto.Message.Trim();
        notice.TargetAudience = dto.TargetAudience;
        notice.ScheduledAt = dto.ScheduledAt;
        notice.ExpiresAt = dto.ExpiresAt;

        // Preserve original publication timestamp.
        if (notice.Status == "Draft" && dto.Status == "Published")
        {
            notice.PublishedAt = now;
        }

        notice.Status = dto.Status;

        // Reconcile read statuses for published notices.
        if (notice.Status == "Published")
        {
            var desiredStatuses = await BuildReadStatusesAsync(notice);

            var desiredTeacherIds = desiredStatuses
                .Where(r => r.TeacherId.HasValue)
                .Select(r => r.TeacherId!.Value)
                .ToHashSet();

            var desiredStudentIds = desiredStatuses
                .Where(r => r.StudentId.HasValue)
                .Select(r => r.StudentId!.Value)
                .ToHashSet();

            // Remove recipients no longer targeted.
            var obsoleteStatuses = notice.ReadStatuses
                .Where(r =>
                    (r.TeacherId.HasValue &&
                     !desiredTeacherIds.Contains(r.TeacherId.Value)) ||
                    (r.StudentId.HasValue &&
                     !desiredStudentIds.Contains(r.StudentId.Value)))
                .ToList();

            foreach (var obsoleteStatus in obsoleteStatuses)
            {
                notice.ReadStatuses.Remove(obsoleteStatus);
                _context.NoticeReadStatuses.Remove(obsoleteStatus);
            }

            // Add new recipients without resetting existing read statuses.
            var existingTeacherIds = notice.ReadStatuses
                .Where(r => r.TeacherId.HasValue)
                .Select(r => r.TeacherId!.Value)
                .ToHashSet();

            var existingStudentIds = notice.ReadStatuses
                .Where(r => r.StudentId.HasValue)
                .Select(r => r.StudentId!.Value)
                .ToHashSet();

            foreach (var status in desiredStatuses)
            {
                if (status.TeacherId.HasValue &&
                    !existingTeacherIds.Contains(status.TeacherId.Value))
                {
                    notice.ReadStatuses.Add(status);
                }

                if (status.StudentId.HasValue &&
                    !existingStudentIds.Contains(status.StudentId.Value))
                {
                    notice.ReadStatuses.Add(status);
                }
            }
        }

        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        return MapNoticeResponse(notice);
    }
    public async Task<bool> DeleteAsync(int noticeId, NoticeActor actor)
    {
        // Validate actor identity
        if (actor.Role == NoticeActorRole.Admin)
        {
            if (actor.TeacherId.HasValue)
            {
                throw new InvalidOperationException(
                    "Admin actor cannot have a TeacherId.");
            }
        }
        else if (actor.Role == NoticeActorRole.Teacher)
        {
            if (!actor.TeacherId.HasValue || actor.TeacherId.Value <= 0)
            {
                throw new InvalidOperationException(
                    "A valid TeacherId is required.");
            }
        }
        else
        {
            throw new InvalidOperationException("Unsupported actor role.");
        }

        var notice = await _context.Notices
            .FirstOrDefaultAsync(n => n.Id == noticeId);

        if (notice == null)
        {
            return false;
        }

        // Teachers can delete only their own notices.
        if (actor.Role == NoticeActorRole.Teacher &&
            notice.CreatedByTeacherId != actor.TeacherId)
        {
            throw new UnauthorizedAccessException(
                "Teachers can delete only notices they created.");
        }

        // Only Draft notices can be permanently deleted.
        if (notice.Status != "Draft")
        {
            throw new InvalidOperationException(
                "Only Draft notices can be permanently deleted. " +
                "Published notices must be cancelled instead.");
        }

        _context.Notices.Remove(notice);

        await _context.SaveChangesAsync();

        return true;
    }
}