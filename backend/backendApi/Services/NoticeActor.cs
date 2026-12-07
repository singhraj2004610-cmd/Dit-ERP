namespace backendApi.Services;

public enum NoticeActorRole
{
    Admin,
    Teacher,
    Student
}

public sealed record NoticeActor(
    NoticeActorRole Role,
    int? TeacherId = null,
    int? StudentId = null
);