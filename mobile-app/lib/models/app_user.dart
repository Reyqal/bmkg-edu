enum UserRole { pelajarUmum, tamu, petugasBmkg }

extension UserRoleLabel on UserRole {
  String get label {
    switch (this) {
      case UserRole.pelajarUmum:
        return 'Pelajar & Umum';
      case UserRole.tamu:
        return 'Mode Tamu';
      case UserRole.petugasBmkg:
        return 'Petugas BMKG';
    }
  }

  String get badgeTitle {
    switch (this) {
      case UserRole.pelajarUmum:
        return 'Penjelajah';
      case UserRole.tamu:
        return 'Tamu';
      case UserRole.petugasBmkg:
        return 'Petugas WAML';
    }
  }
}

class AppUser {
  final String displayName;
  final String identifier;
  final UserRole role;
  final String schoolName;
  final String educationLevel;

  const AppUser({
    required this.displayName,
    required this.identifier,
    required this.role,
    this.schoolName = 'SMA Negeri 1 Palu',
    this.educationLevel = 'SMA',
  });

  AppUser copyWith({
    String? displayName,
    String? identifier,
    UserRole? role,
    String? schoolName,
    String? educationLevel,
  }) {
    return AppUser(
      displayName: displayName ?? this.displayName,
      identifier: identifier ?? this.identifier,
      role: role ?? this.role,
      schoolName: schoolName ?? this.schoolName,
      educationLevel: educationLevel ?? this.educationLevel,
    );
  }
}
